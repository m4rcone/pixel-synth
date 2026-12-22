import { describe, expect, it } from "vitest";
import { renderPixels } from "@/lib/editor/pipeline";
import type { Pixels } from "@/lib/editor/pixels";
import {
  DEFAULT_FILTERS,
  DEFAULT_SETTINGS,
  FILTER_LIMITS,
} from "@/lib/editor/settings";
import { decodeSettings } from "@/lib/editor/share";
import {
  describeTuning,
  isNeutral,
  NEUTRAL_TUNING,
  TUNING_SLIDERS,
  tuningReadout,
  type Tuning,
} from "@/lib/instrument";
import {
  renderTuned,
  tunedCode,
  tunedSettings,
  variantCode,
  variantSettings,
} from "@/lib/instrument-engine";
import { getPalettePreset } from "@/lib/palettes";
import { VARIANT_ALGORITHMS, VARIANT_PALETTES } from "@/lib/samples";

/** A small picture with a tone in every pixel: a ramp across, hues down. */
function picture(width: number, height: number): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      const tone = (x / (width - 1)) * 255;
      data[at] = tone;
      data[at + 1] = (tone + (y / (height - 1)) * 128) % 256;
      data[at + 2] = 255 - tone;
      data[at + 3] = 255;
    }
  }
  return { data, width, height };
}

const [slider] = TUNING_SLIDERS;
const brightness = TUNING_SLIDERS[1];
const tuned: Tuning = {
  contrast: 0.2,
  brightness: 0.8,
  edges: 0,
  invert: true,
};

describe("the landing instrument's tuning", () => {
  it("starts at the editor's defaults", () => {
    expect(NEUTRAL_TUNING).toEqual({
      contrast: DEFAULT_FILTERS.contrast,
      brightness: DEFAULT_FILTERS.brightness,
      edges: DEFAULT_FILTERS.edges,
      invert: DEFAULT_SETTINGS.invert,
    });
    expect(isNeutral(NEUTRAL_TUNING)).toBe(true);
    expect(isNeutral({ ...NEUTRAL_TUNING })).toBe(true);
    expect(isNeutral({ ...NEUTRAL_TUNING, invert: true })).toBe(false);
    expect(isNeutral({ ...NEUTRAL_TUNING, edges: 0.01 })).toBe(false);
  });

  it.each(TUNING_SLIDERS)(
    "gives $label the editor's range, shown from its default",
    ({ key, min, max, zero }) => {
      expect({ min, max }).toEqual(FILTER_LIMITS[key]);
      expect(zero).toBe(DEFAULT_FILTERS[key]);
    },
  );

  it("reads a value out as the editor does", () => {
    expect(tuningReadout(slider, 0.2)).toBe("0.20");
    expect(tuningReadout(slider, -0.5)).toBe("-0.50");
    // Centered on the default, never "-0.00".
    expect(tuningReadout(brightness, 1)).toBe("0.00");
    expect(tuningReadout(brightness, 0.8)).toBe("-0.20");
    expect(tuningReadout(brightness, 0.999)).toBe("0.00");
  });

  it("describes what a tuning changes", () => {
    expect(describeTuning(NEUTRAL_TUNING)).toBe("");
    expect(describeTuning(tuned)).toBe(
      "contrast 0.20, brightness -0.20, inverted",
    );
    expect(describeTuning({ ...NEUTRAL_TUNING, edges: 1 })).toBe("edges 1.00");
  });
});

describe("the landing instrument's engine", () => {
  it.each(VARIANT_PALETTES)("gives %s the look its picture has", (palette) => {
    const settings = variantSettings(VARIANT_ALGORITHMS[0], palette, 0.5);
    const preset = getPalettePreset(palette);
    expect(settings).toEqual({
      ...DEFAULT_SETTINGS,
      algorithm: VARIANT_ALGORITHMS[0],
      scale: 0.5,
      color: preset
        ? {
            ...DEFAULT_SETTINGS.color,
            mode: "palette",
            palette,
            match: preset.match,
          }
        : DEFAULT_SETTINGS.color,
    });
  });

  it("draws characters at the font's own size, and says so in its link", () => {
    for (const palette of [null, "gameboy"]) {
      expect(variantSettings("ascii", palette, 1).ascii.size).toBe(1);
      const code = tunedCode("edge-ascii", palette, tuned);
      expect(decodeSettings(code)?.settings.ascii.size).toBe(1);
    }
  });

  it("is the look its link opens, by its names over the code it may need", () => {
    for (const algorithm of VARIANT_ALGORITHMS) {
      const code = variantCode(algorithm);
      const base = code ? decodeSettings(code)!.settings : DEFAULT_SETTINGS;
      // As settings-from-url.tsx applies `?s=`, then `?algorithm=`.
      expect({ ...base, algorithm }, algorithm).toEqual(
        variantSettings(algorithm, null, null),
      );
    }
    expect(variantCode("ascii")).toBeDefined();
    expect(variantCode("floyd-steinberg")).toBeUndefined();
  });

  it("takes anything that isn't a preset for 1-bit", () => {
    for (const palette of [null, "1-bit", "custom", "extracted", "nope"]) {
      expect(variantSettings("atkinson", palette, 1).color.mode).toBe("mono");
    }
  });

  it("renders an untouched look as its pre-rendered picture", () => {
    const source = picture(48, 32);
    for (const palette of [null, "gameboy"]) {
      expect(tunedSettings("bayer-4-4", palette, 0.5, NEUTRAL_TUNING)).toEqual(
        variantSettings("bayer-4-4", palette, 0.5),
      );
      const shown = renderPixels(
        source,
        variantSettings("bayer-4-4", palette, 0.5),
        { dither: true },
      ).pixels;
      const live = renderTuned(
        source,
        "bayer-4-4",
        palette,
        0.5,
        NEUTRAL_TUNING,
      );
      expect(live.width).toBe(24);
      expect(live.height).toBe(16);
      expect(Buffer.from(live.data).equals(Buffer.from(shown.data))).toBe(true);
    }
  });

  it.each([
    ["contrast", { ...NEUTRAL_TUNING, contrast: 0.6 }],
    ["brightness", { ...NEUTRAL_TUNING, brightness: 1.5 }],
    ["edges", { ...NEUTRAL_TUNING, edges: 1 }],
    ["invert", { ...NEUTRAL_TUNING, invert: true }],
  ] as const)("renders another picture with %s", (_, tuning) => {
    const source = picture(48, 32);
    const before = renderTuned(
      source,
      "floyd-steinberg",
      null,
      1,
      NEUTRAL_TUNING,
    );
    const after = renderTuned(source, "floyd-steinberg", null, 1, tuning);
    expect(Buffer.from(after.data).equals(Buffer.from(before.data))).toBe(
      false,
    );
  });

  it("hands the tuned look to the editor as a settings code", () => {
    const shared = decodeSettings(tunedCode("stucki", "nes", tuned));
    expect(shared?.settings).toEqual(
      tunedSettings("stucki", "nes", null, tuned),
    );
    // What the instrument doesn't set stays the editor's default.
    expect(shared?.settings.filters).toEqual({
      ...DEFAULT_FILTERS,
      contrast: 0.2,
      brightness: 0.8,
    });
    expect(shared?.settings.invert).toBe(true);
  });
});
