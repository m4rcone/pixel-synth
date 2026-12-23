import { describe, expect, it } from "vitest";
import { inkAngle, inkMasks, lightPlanes } from "../cmyk";
import { SRGB_TO_LINEAR } from "../color";
import { exportFileName } from "../file-name";
import { inkList, INKS, LIGHTS, processInks } from "../inks";
import { renderPixels, renderText } from "../pipeline";
import { createPixels, type Pixels } from "../pixels";
import { composeInks } from "../plates";
import { renderSeparation } from "../separation";
import {
  COLOR_MODES,
  DEFAULT_SETTINGS,
  type DitherChoice,
  type EditorSettings,
} from "../settings";

function solid(rgb: [number, number, number], size = 64, alpha = 255): Pixels {
  const pixels = createPixels(size, size);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data.set([...rgb, alpha], i);
  }
  return pixels;
}

const rgb = (patch: Partial<EditorSettings> = {}): EditorSettings => ({
  ...DEFAULT_SETTINGS,
  ...patch,
  color: { ...DEFAULT_SETTINGS.color, mode: "rgb" },
});

/** Share of pixels with each light lit. */
function lit(src: Pixels, settings: EditorSettings) {
  const masks = inkMasks(src, settings);
  return LIGHTS.map(
    (_, n) => masks.filter((mask) => mask & (1 << n)).length / masks.length,
  );
}

describe("RGB", () => {
  it("is a mode of its own, after the ones links already name", () => {
    expect(COLOR_MODES).toEqual(["mono", "palette", "cmyk", "rgb"]);
    expect(processInks("rgb")).toBe(LIGHTS);
    expect(processInks("cmyk")).toBe(INKS);
    expect(processInks("mono")).toBeNull();
    expect(processInks("palette")).toBeNull();
  });

  it("turns the screens 30° apart, green on the angle that is set", () => {
    expect(LIGHTS.map(({ offset }) => inkAngle(45, offset))).toEqual([
      15, 45, 75,
    ]);
    expect(LIGHTS.map(({ offset }) => inkAngle(0, offset))).toEqual([
      150, 0, 30,
    ]);
  });

  it("takes each light from its channel, or the light itself in linear light", () => {
    const [red, green, blue] = lightPlanes(solid([200, 120, 60], 2));
    expect([red[0], green[3], blue[1]]).toEqual([200, 120, 60]);
    const linear = lightPlanes(solid([200, 120, 60], 2), true);
    [200, 120, 60].forEach((value, n) =>
      expect(linear[n][0]).toBeCloseTo(255 * SRGB_TO_LINEAR[value], 3),
    );
  });

  it("gives every light its share, with every kind of algorithm", () => {
    const color: [number, number, number] = [200, 120, 60];
    const algorithms: DitherChoice[] = [
      "floyd-steinberg",
      "bayer-8-8",
      "blue-noise",
      "random-dither",
      "halftone",
      "line-screen",
    ];
    for (const algorithm of algorithms) {
      lit(solid(color, 128), rgb({ algorithm })).forEach((share, n) =>
        expect(share, `${algorithm} ${LIGHTS[n].name}`).toBeCloseTo(
          color[n] / 255,
          1,
        ),
      );
    }
    // In linear light, as much of the light as the color gives off.
    lit(solid(color, 128), rgb({ linear: true })).forEach((share, n) =>
      expect(share).toBeCloseTo(SRGB_TO_LINEAR[color[n]], 1),
    );
  });

  it("renders in eight colors: each light on or off", () => {
    const pixels = createPixels(64, 48);
    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 64; x++) {
        pixels.data.set(
          [(x * 255) / 63, (y * 255) / 47, ((x + y) * 255) / 110, 255],
          (y * 64 + x) * 4,
        );
      }
    }
    for (const algorithm of ["floyd-steinberg", "halftone", "ascii"] as const) {
      const { data } = renderPixels(pixels, rgb({ algorithm }), {
        dither: true,
      }).pixels;
      const colors = new Set<string>();
      for (let i = 0; i < data.length; i += 4) {
        expect([0, 255]).toContain(data[i]);
        expect([0, 255]).toContain(data[i + 1]);
        expect([0, 255]).toContain(data[i + 2]);
        expect(data[i + 3]).toBe(255);
        colors.add(`${data[i]},${data[i + 1]},${data[i + 2]}`);
      }
      expect(colors.size, algorithm).toBe(8);
    }
  });

  it("is black with no light and white with all three", () => {
    const render = (color: [number, number, number]) => [
      ...renderPixels(solid(color, 8), rgb(), {
        dither: true,
      }).pixels.data.subarray(0, 4),
    ];
    expect(render([0, 0, 0])).toEqual([0, 0, 0, 255]);
    expect(render([255, 255, 255])).toEqual([255, 255, 255, 255]);
    expect(render([255, 0, 0])).toEqual([255, 0, 0, 255]);
    expect(render([0, 255, 255])).toEqual([0, 255, 255, 255]);
  });

  it("keeps the lights' ordered patterns apart", () => {
    // A mid gray under one mask would light whole pixels white or leave
    // them black; with a mask per light, most are a color.
    const { data } = renderPixels(
      solid([128, 128, 128], 64),
      rgb({ algorithm: "blue-noise" }),
      { dither: true },
    ).pixels;
    let colored = 0;
    for (let i = 0; i < data.length; i += 4) {
      colored += +(data[i] !== data[i + 1] || data[i + 1] !== data[i + 2]);
    }
    expect(colored / (64 * 64)).toBeGreaterThan(0.5);
  });

  it("copies alpha", () => {
    const { data } = renderPixels(solid([40, 160, 220], 16, 0), rgb(), {
      dither: true,
    }).pixels;
    expect(data[3]).toBe(0);
  });

  it("separates into three lights that add up on black", () => {
    const list = inkList(rgb(), null);
    expect(list).toEqual({
      paper: "#000000",
      blend: "add",
      inks: [
        { id: "red", name: "Red", color: "#ff0000" },
        { id: "green", name: "Green", color: "#00ff00" },
        { id: "blue", name: "Blue", color: "#0000ff" },
      ],
    });
    const source = solid([200, 120, 60], 32);
    for (const algorithm of ["floyd-steinberg", "halftone"] as const) {
      const look = rgb({ algorithm });
      const { separation } = renderSeparation(source, look);
      expect(separation.inks.map((ink) => ink.id)).toEqual([
        "red",
        "green",
        "blue",
      ]);
      expect(composeInks(separation).data).toEqual(
        renderPixels(source, look, { dither: true }).pixels.data,
      );
    }
  });

  it("writes light characters in a text, as its render draws them", () => {
    // Left dark, right light: the heavier characters are on the right.
    const pixels = createPixels(48, 16);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 48; x++) {
        const value = x < 24 ? 20 : 235;
        pixels.data.set([value, value, value, 255], (y * 48 + x) * 4);
      }
    }
    const ascii = { ...DEFAULT_SETTINGS.ascii, size: 1 };
    const look = rgb({ algorithm: "ascii", ascii });
    const [line] = renderText(pixels, look).split("\n");
    expect(line.slice(0, 4).trim()).toBe("");
    expect(line.slice(4).trim()).toHaveLength(4);
    // CMYK's inks are dark on white: the other way around.
    const [inked] = renderText(pixels, {
      ...look,
      color: { ...DEFAULT_SETTINGS.color, mode: "cmyk" },
    }).split("\n");
    expect(inked.slice(0, 4).trim()).toHaveLength(4);
    expect(inked.slice(4).trim()).toBe("");
  });

  it("names its files", () => {
    expect(exportFileName("Sky.png", rgb(), 2, "png")).toBe(
      "sky-floyd-steinberg-rgb-2x.png",
    );
  });
});
