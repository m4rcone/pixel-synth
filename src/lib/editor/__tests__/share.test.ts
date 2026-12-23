import { describe, expect, it } from "vitest";
import { MAX_PALETTE_COLORS, resolvePaletteId } from "@/lib/palettes";
import { DEFAULT_SETTINGS, type EditorSettings } from "../settings";
import {
  decodeSettings,
  encodeSettings,
  SHARE_PARAM,
  settingsUrl,
} from "../share";

const encode = (data: unknown) =>
  btoa(
    // A hand-made link can hold any character, as a JSON escape.
    JSON.stringify(data).replace(
      /[^\0-\xff]/g,
      (character) =>
        `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`,
    ),
  )
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const changed: EditorSettings = {
  ...DEFAULT_SETTINGS,
  algorithm: "atkinson",
  scale: 0.35,
  diffusion: 0.75,
  threshold: 96,
  scan: "raster",
  seed: 4242,
  linear: true,
  screen: {
    size: 14,
    angle: 22.5,
    shape: "diamond",
    displace: 1.5,
    wave: 0.4,
    wavelength: 20,
  },
  ascii: {
    size: 3,
    set: "text",
    custom: " .oO@",
    text: "Hello, world",
    edges: 80,
    dark: true,
  },
  filters: {
    blackPoint: 12,
    whitePoint: 240,
    gamma: 1.4,
    brightness: 1.2,
    contrast: -0.3,
    saturation: 1.4,
    blur: 1.5,
    sharpen: 0.8,
    noise: 0.1,
    edges: 0.6,
  },
  invert: true,
  colorCount: 3,
  background: "#f4efe6",
  tones: {
    highlights: { color: "#ffeecc", range: 255 },
    midtones: { color: "#E53935", range: 150 },
    shadows: { color: "#112233", range: 60 },
  },
  color: {
    mode: "palette",
    palette: "custom",
    match: "brightness",
    extractCount: 12,
    custom: ["#000000", "#ff0000", "#ffffff"],
    black: 0.8,
  },
  misregister: 3,
  tile: "mirror",
  knockout: { enabled: true, color: "#1a2b3c", tolerance: 22, feather: 35 },
};

describe("settings links", () => {
  it("round-trips every setting", () => {
    const shared = decodeSettings(encodeSettings(changed));
    expect(shared).toEqual({
      settings: changed,
      custom: changed.color.custom,
    });
  });

  it("keeps the defaults tiny and URL-safe", () => {
    const code = encodeSettings(DEFAULT_SETTINGS);
    expect(code.length).toBeLessThan(30);
    expect(encodeSettings(changed)).toMatch(/^[\w-]+$/);
    expect(decodeSettings(code)).toEqual({
      settings: DEFAULT_SETTINGS,
      custom: null,
    });
  });

  it("carries the custom palette only when it is selected", () => {
    const preset = {
      ...changed,
      color: { ...changed.color, palette: "gameboy" as const },
    };
    expect(decodeSettings(encodeSettings(preset))?.custom).toBeNull();
  });

  it.each(["darkroom", "pixelsynth"])(
    "reads %s, a palette that is gone, as its replacement",
    (palette) => {
      expect(resolvePaletteId(palette)).toBe("pico8");
      const shared = decodeSettings(
        encode({ v: 1, color: { mode: "palette", palette } }),
      )!;
      expect(shared.settings.color).toMatchObject({
        mode: "palette",
        palette: "pico8",
      });
    },
  );

  it("still reads links that carry the old dithered flag", () => {
    expect(decodeSettings(encode({ v: 1, d: 1 }))).toEqual({
      settings: { ...DEFAULT_SETTINGS, scale: 1 },
      custom: null,
    });
  });

  it("opens the whole image from links made before images opened smaller", () => {
    const scaleOf = (data: object) =>
      decodeSettings(encode({ v: 1, ...data }))!.settings.scale;
    // They left the scale out where it was 100%, the default then.
    expect(scaleOf({ algorithm: "atkinson" })).toBe(1);
    expect(scaleOf({ scale: 0.4 })).toBe(0.4);
    // Today's say it, and the whole image reads the same both ways.
    expect(scaleOf({ scale: null })).toBeNull();
    for (const scale of [null, 0.05, 0.37, 1]) {
      const link = encodeSettings({ ...DEFAULT_SETTINGS, scale });
      expect(decodeSettings(link)!.settings.scale).toBe(scale);
    }
    for (const broken of ["0.5", true, {}]) {
      expect(scaleOf({ scale: broken })).toBe(1);
    }
  });

  it("draws characters at the size older links and looks had them", () => {
    const asciiOf = (data: object) =>
      decodeSettings(encode({ v: 1, ...data }))!.settings.ascii;
    const { ascii } = DEFAULT_SETTINGS;
    for (const algorithm of ["ascii", "edge-ascii"] as const) {
      // They left the size out where it was the font's own, the default then.
      expect(asciiOf({ algorithm })).toEqual({ ...ascii, size: 1 });
      expect(asciiOf({ algorithm, ascii: { dark: true } })).toEqual({
        ...ascii,
        size: 1,
        dark: true,
      });
      for (const size of [1, 2, 3]) {
        const settings = { ...changed, algorithm, ascii: { ...ascii, size } };
        const link = encodeSettings(settings);
        expect(decodeSettings(link)!.settings.ascii.size).toBe(size);
      }
    }
    // One that draws none says nothing of it: today's default, later on.
    expect(asciiOf({ algorithm: "atkinson" })).toEqual(ascii);
  });

  it("clamps out-of-range values and drops invalid ones", () => {
    const shared = decodeSettings(
      encode({
        v: 1,
        algorithm: "not-an-algorithm",
        scale: 50,
        filters: { contrast: -9, blur: "a lot", noise: 0.5, gamma: 40 },
        colorCount: 7,
        tones: {
          midtones: { color: "red", range: 999 },
          highlights: { range: 10 },
        },
        color: { mode: "neon", palette: "nope", extractCount: 500 },
        custom: ["#fff"],
        d: "yes",
      }),
    )!;
    const { settings } = shared;
    expect(settings.algorithm).toBe(DEFAULT_SETTINGS.algorithm);
    expect(settings.scale).toBe(1);
    expect(settings.filters).toEqual({
      ...DEFAULT_SETTINGS.filters,
      contrast: -1,
      noise: 0.5,
      gamma: 3,
    });
    expect(settings.colorCount).toBe(DEFAULT_SETTINGS.colorCount);
    expect(settings.tones.midtones).toEqual({
      color: DEFAULT_SETTINGS.tones.midtones.color,
      range: 255,
    });
    expect(settings.tones.highlights.range).toBe(255);
    expect(settings.color.mode).toBe("mono");
    expect(settings.color.palette).toBe(DEFAULT_SETTINGS.color.palette);
    expect(settings.color.extractCount).toBe(MAX_PALETTE_COLORS);
    expect(shared.custom).toBeNull();
  });

  it("clamps the threshold and seed, and checks the scan order", () => {
    const read = (data: object) =>
      decodeSettings(encode({ v: 1, ...data }))!.settings;
    expect(read({ threshold: 0 }).threshold).toBe(1);
    expect(read({ threshold: 300 }).threshold).toBe(255);
    expect(read({ threshold: 99.6 }).threshold).toBe(100);
    expect(read({ threshold: "dark" }).threshold).toBe(128);
    expect(read({ seed: -5 }).seed).toBe(0);
    expect(read({ seed: 1e12 }).seed).toBe(999_999);
    expect(read({ seed: 12.4 }).seed).toBe(12);
    expect(read({ scan: "spiral" }).scan).toBe("auto");
    expect(read({ scan: "serpentine" }).scan).toBe("serpentine");
    expect(read({ linear: "yes" }).linear).toBe(false);
    expect(read({ linear: true }).linear).toBe(true);
  });

  it("leaves the new settings out of a default link", () => {
    const data = JSON.parse(atob(encodeSettings(DEFAULT_SETTINGS)));
    expect(data).toEqual({ v: 1, scale: null });
  });

  it("clamps the screen and keeps its cell size whole", () => {
    const { screen } = decodeSettings(
      encode({
        v: 1,
        screen: {
          size: 900.4,
          angle: -30,
          shape: "star",
          displace: 10,
          wave: "big",
          wavelength: 1,
        },
      }),
    )!.settings;
    expect(screen).toEqual({
      ...DEFAULT_SETTINGS.screen,
      size: 64,
      angle: 0,
      displace: 4,
      wavelength: 2,
    });
    expect(
      decodeSettings(encode({ v: 1, screen: { size: 9.6 } }))!.settings.screen
        .size,
    ).toBe(10);
  });

  it("clamps the characters and keeps only what the font draws", () => {
    const { ascii } = decodeSettings(
      encode({
        v: 1,
        ascii: {
          size: 9.4,
          set: "runes",
          custom: "  aç\u00e3o  \u2728 #",
          text: `  Ol\u00e1,\n\nmundo ${"x".repeat(400)}`,
          edges: -20,
          dark: "yes",
        },
      }),
    )!.settings;
    expect(ascii).toEqual({
      ...DEFAULT_SETTINGS.ascii,
      size: 4,
      custom: " ação#",
      text: `Olá, mundo ${"x".repeat(269)}`,
      edges: 0,
    });
    expect(
      decodeSettings(encode({ v: 1, ascii: { size: 3.4, edges: 33.3 } }))!
        .settings.ascii,
    ).toEqual({ ...DEFAULT_SETTINGS.ascii, size: 3, edges: 33 });
  });

  it("writes typed characters as a link reads them", () => {
    // btoa takes Latin-1 only: what the font can't draw never gets there.
    const typed = {
      ...DEFAULT_SETTINGS,
      ascii: {
        ...DEFAULT_SETTINGS.ascii,
        custom: "\u2591\u2592 \u00e9#",
        text: "\u65e5\u672c Se\u00f1or, ação",
      },
    };
    expect(decodeSettings(encodeSettings(typed))?.settings.ascii).toEqual({
      ...DEFAULT_SETTINGS.ascii,
      custom: " é#",
      text: "Senor, ação",
    });
  });

  it("clamps the misregistration and checks the tile", () => {
    const read = (data: object) =>
      decodeSettings(encode({ v: 1, ...data }))!.settings;
    expect(read({ misregister: 99, tile: "repeat" })).toMatchObject({
      misregister: 8,
      tile: "repeat",
    });
    expect(read({ misregister: -4, tile: "brick" })).toMatchObject({
      misregister: 0,
      tile: "off",
    });
    expect(read({ misregister: 2.6, tile: 1 })).toMatchObject({
      misregister: 3,
      tile: "off",
    });
    expect(read({ misregister: "2" }).misregister).toBe(0);
    // Links from before either existed open as they did.
    expect(read({})).toMatchObject({ misregister: 0, tile: "off" });
  });

  it("reads the negative, the edges, RGB and the knockout, and checks them", () => {
    const read = (data: object) =>
      decodeSettings(encode({ v: 1, ...data }))!.settings;
    expect(read({ invert: true }).invert).toBe(true);
    expect(read({ invert: "yes" }).invert).toBe(false);
    expect(read({ filters: { edges: 7 } }).filters.edges).toBe(1);
    expect(read({ filters: { edges: -1 } }).filters.edges).toBe(0);
    expect(read({ color: { mode: "rgb" } }).color.mode).toBe("rgb");
    expect(
      read({
        knockout: {
          enabled: true,
          color: "#ABCDEF",
          tolerance: 250,
          feather: 12.6,
        },
      }).knockout,
    ).toEqual({ enabled: true, color: "#ABCDEF", tolerance: 100, feather: 13 });
    // What isn't a color, a number or a flag stays at its default.
    expect(
      read({
        knockout: {
          enabled: 1,
          color: "red",
          tolerance: "wide",
          feather: -3,
        },
      }).knockout,
    ).toEqual({ ...DEFAULT_SETTINGS.knockout, feather: 0 });
    expect(read({ knockout: "black" }).knockout).toEqual(
      DEFAULT_SETTINGS.knockout,
    );
    // Links from before any of them existed open as they did.
    expect(read({})).toMatchObject({
      invert: false,
      knockout: DEFAULT_SETTINGS.knockout,
    });
    // Only what changed travels.
    const data = JSON.parse(
      atob(
        encodeSettings({
          ...DEFAULT_SETTINGS,
          knockout: { ...DEFAULT_SETTINGS.knockout, enabled: true },
        }),
      ),
    );
    expect(data).toEqual({ v: 1, scale: null, knockout: { enabled: true } });
  });

  it("carries CMYK mode and clamps its black amount", () => {
    const cmyk = {
      ...DEFAULT_SETTINGS,
      color: { ...DEFAULT_SETTINGS.color, mode: "cmyk" as const, black: 1 },
    };
    expect(decodeSettings(encodeSettings(cmyk))?.settings).toEqual(cmyk);
    const clamped = decodeSettings(
      encode({ v: 1, color: { mode: "cmyk", black: 7 } }),
    );
    expect(clamped?.settings.color).toMatchObject({ mode: "cmyk", black: 1 });
    expect(
      decodeSettings(encode({ v: 1, color: { mode: "hsl" } }))?.settings.color
        .mode,
    ).toBe("mono");
  });

  it("carries a transparent background", () => {
    const transparent = { ...DEFAULT_SETTINGS, background: null };
    expect(
      decodeSettings(encodeSettings(transparent))?.settings.background,
    ).toBeNull();
    expect(
      decodeSettings(encode({ v: 1, background: "blue" }))?.settings.background,
    ).toBe(DEFAULT_SETTINGS.background);
  });

  it("rejects codes it can't read", () => {
    expect(decodeSettings("%%%")).toBeNull();
    expect(decodeSettings(encode([1, 2]))).toBeNull();
    expect(decodeSettings(encode({ v: 2 }))).toBeNull();
  });

  it("builds an editor link with the code", () => {
    const url = new URL(settingsUrl("https://pixelsynth.art", changed));
    expect(url.pathname).toBe("/editor");
    expect(
      decodeSettings(url.searchParams.get(SHARE_PARAM)!)?.settings,
    ).toEqual(changed);
  });
});
