import { describe, expect, it } from "vitest";
import { decodeSettings, encodeSettings } from "@/lib/editor/share";
import {
  MAX_SAVED_PRESETS,
  PANEL_PRESETS,
  parseSavedPresets,
  presetCode,
  presetResolution,
  presetSettings,
  PRESETS,
  resolutionScale,
  savedPresetSettings,
} from "@/lib/editor/presets";
import {
  DEFAULT_SETTINGS,
  processedSize,
  type EditorSettings,
} from "@/lib/editor/settings";

const current: EditorSettings = {
  ...DEFAULT_SETTINGS,
  scale: 0.5,
  algorithm: "stucki",
  filters: { ...DEFAULT_SETTINGS.filters, blur: 2 },
  color: {
    ...DEFAULT_SETTINGS.color,
    custom: ["#112233", "#445566", "#778899"],
  },
};

const size = { width: 800, height: 600 };

/** The pixel count a scale processes the test image at. */
const pixelsAt = (scale: number | null) => {
  const { width, height } = processedSize(size, scale);
  return width * height;
};

describe("presets", () => {
  it.each(PRESETS.map((preset) => [preset.id, preset] as const))(
    "%s gives valid settings at its own resolution, keeping the custom palette",
    (_, preset) => {
      const settings = presetSettings(preset, current, size);
      // Settings within every limit come back unchanged from a share code.
      expect(decodeSettings(encodeSettings(settings))?.settings).toEqual({
        ...settings,
        color: { ...settings.color, custom: DEFAULT_SETTINGS.color.custom },
      });
      expect(settings.scale).toBe(resolutionScale(preset.resolution, size));
      expect(settings.color.custom).toEqual(current.color.custom);
      // The look starts from the defaults: the blur is gone.
      expect(settings.filters.blur).toBe(DEFAULT_SETTINGS.filters.blur);
    },
  );

  it("has unique ids", () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
  });

  it("offers three in the panel, which holds five with the visitor's", () => {
    expect(PANEL_PRESETS.map((preset) => preset.name)).toEqual([
      "Pixel art",
      "Game Boy",
      "Newsprint",
    ]);
    expect(PANEL_PRESETS.length + MAX_SAVED_PRESETS).toBe(5);
  });

  it("gives each look its grain, whatever the scale before it", () => {
    const look = (id: string, from: EditorSettings) =>
      presetSettings(PRESETS.find((p) => p.id === id)!, from, size);
    const pixelArt = look("pixel-art", current);
    // The ones that imitate no screen take the size images open at.
    const newsprint = look("newsprint", pixelArt);
    expect(newsprint.scale).toBeNull();
    const gameBoy = look("game-boy", newsprint);
    expect(pixelsAt(gameBoy.scale) / (160 * 144)).toBeCloseTo(1, 1);
    const mac = look("classic-mac", pixelArt);
    expect(pixelsAt(mac.scale) / (512 * 342)).toBeCloseTo(1, 1);
    expect(pixelsAt(pixelArt.scale) / (128 * 96)).toBeCloseTo(1, 1);
  });

  it("changes nothing when applied again, or at a scale of the same size", () => {
    for (const preset of PRESETS) {
      const once = presetSettings(preset, current, size);
      expect(presetSettings(preset, once, size)).toEqual(once);
    }
    // 0.16 and 0.1601 both process 800×600 at 128×96: the scale stays.
    const pixelArt = PRESETS.find((p) => p.id === "pixel-art")!;
    const nudged = {
      ...presetSettings(pixelArt, current, size),
      scale: 0.1601,
    };
    expect(presetSettings(pixelArt, nudged, size)).toEqual(nudged);
  });

  it("keeps the scale with no image to count a look's pixels on", () => {
    for (const preset of PRESETS) {
      expect(presetSettings(preset, current, null).scale).toBe(
        preset.resolution === "auto" ? null : current.scale,
      );
    }
  });
});

describe("saved presets", () => {
  const other = { width: 1800, height: 1200 };

  it("save a look without the scale, with the pixel count it had", () => {
    expect(presetResolution(current, size)).toBe(400 * 300);
    expect(presetResolution({ ...current, scale: 1 }, size)).toBe("full");
    expect(presetResolution(current, null)).toBeUndefined();
    // Left at the size images open at, it follows the image, if any.
    const untouched = { ...current, scale: null };
    expect(presetResolution(untouched, size)).toBe("auto");
    expect(presetResolution(untouched, null)).toBe("auto");
    const saved = {
      id: "a",
      name: "Mine",
      code: presetCode(current),
      resolution: presetResolution(current, size),
    };
    // Applied right away, it gives the settings it was saved from.
    expect(savedPresetSettings(saved, current, size)).toEqual(current);
    // On another image, the same pixel count: the same grain.
    const applied = savedPresetSettings(saved, DEFAULT_SETTINGS, other)!;
    const { width, height } = processedSize(other, applied.scale);
    expect((width * height) / (400 * 300)).toBeCloseTo(1, 2);
  });

  it("apply one saved at full scale, or at the opening size, at the same", () => {
    const saved = { id: "a", name: "Mine", code: presetCode(current) };
    const scaleWith = (resolution: "auto" | "full") =>
      savedPresetSettings({ ...saved, resolution }, current, other)?.scale;
    expect(scaleWith("full")).toBe(1);
    expect(scaleWith("auto")).toBeNull();
  });

  it("apply one saved before resolutions were kept at the current scale", () => {
    const saved = { id: "a", name: "Mine", code: presetCode(current) };
    const applied = savedPresetSettings(
      saved,
      { ...DEFAULT_SETTINGS, scale: 0.25 },
      other,
    );
    // The code carries no custom palette (it isn't the one in use), so the
    // current one stays.
    expect(applied).toEqual({
      ...current,
      scale: 0.25,
      color: { ...current.color, custom: DEFAULT_SETTINGS.color.custom },
    });
  });

  it("are all read back, however many", () => {
    const many = Array.from({ length: MAX_SAVED_PRESETS + 1 }, (_, i) => ({
      id: `${i}`,
      name: `Look ${i}`,
      code: "x",
    }));
    expect(parseSavedPresets(JSON.stringify(many))).toEqual(many);
  });

  it("drop what they can't read", () => {
    expect(parseSavedPresets(null)).toEqual([]);
    expect(parseSavedPresets("not json")).toEqual([]);
    expect(parseSavedPresets('{"id":"a"}')).toEqual([]);
    expect(
      parseSavedPresets(
        JSON.stringify([
          { id: "a", name: "Kept", code: "x" },
          { id: "b", name: "  ", code: "x" },
          { id: 3, name: "Bad id", code: "x" },
          { id: "c", name: "Sized", code: "x", resolution: 12288.4 },
          { id: "d", name: "Full", code: "x", resolution: "full" },
          { id: "h", name: "Auto", code: "x", resolution: "auto" },
          { id: "e", name: "Odd size", code: "x", resolution: "big" },
          { id: "f", name: "No size", code: "x", resolution: 0 },
          { id: "g", name: "Z", code: "x" },
        ]),
      ),
    ).toEqual([
      { id: "a", name: "Kept", code: "x" },
      { id: "c", name: "Sized", code: "x", resolution: 12288 },
      { id: "d", name: "Full", code: "x", resolution: "full" },
      { id: "h", name: "Auto", code: "x", resolution: "auto" },
      { id: "e", name: "Odd size", code: "x" },
      { id: "f", name: "No size", code: "x" },
      { id: "g", name: "Z", code: "x" },
    ]);
    expect(
      savedPresetSettings(
        { id: "a", name: "Broken", code: "%%" },
        current,
        size,
      ),
    ).toBeNull();
  });
});
