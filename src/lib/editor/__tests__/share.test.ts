import { describe, expect, it } from "vitest";
import { MAX_PALETTE_COLORS } from "@/lib/palettes";
import { DEFAULT_SETTINGS, type EditorSettings } from "../settings";
import {
  decodeSettings,
  encodeSettings,
  SHARE_PARAM,
  settingsUrl,
} from "../share";

const encode = (data: unknown) =>
  btoa(JSON.stringify(data))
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
  },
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
    expect(code.length).toBeLessThan(20);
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

  it("reads a retired palette id as its replacement", () => {
    const shared = decodeSettings(
      encode({ v: 1, color: { mode: "palette", palette: "darkroom" } }),
    )!;
    expect(shared.settings.color.palette).toBe("pixelsynth");
  });

  it("still reads links that carry the old dithered flag", () => {
    expect(decodeSettings(encode({ v: 1, d: 1 }))).toEqual({
      settings: DEFAULT_SETTINGS,
      custom: null,
    });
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
    expect(data).toEqual({ v: 1 });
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
      decodeSettings(encode({ v: 1, color: { mode: "rgb" } }))?.settings.color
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
