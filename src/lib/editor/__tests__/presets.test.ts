import { describe, expect, it } from "vitest";
import { decodeSettings, encodeSettings } from "@/lib/editor/share";
import {
  parseSavedPresets,
  presetCode,
  presetSettings,
  PRESETS,
  savedPresetSettings,
} from "@/lib/editor/presets";
import { DEFAULT_SETTINGS, type EditorSettings } from "@/lib/editor/settings";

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

describe("presets", () => {
  it.each(PRESETS.map((preset) => [preset.id, preset] as const))(
    "%s gives valid settings, keeping the scale and the custom palette",
    (_, preset) => {
      const settings = presetSettings(preset, current, {
        width: 800,
        height: 600,
      });
      // Settings within every limit come back unchanged from a share code.
      expect(decodeSettings(encodeSettings(settings))?.settings).toEqual({
        ...settings,
        color: { ...settings.color, custom: DEFAULT_SETTINGS.color.custom },
      });
      if (preset.id !== "pixel-art") expect(settings.scale).toBe(0.5);
      expect(settings.color.custom).toEqual(current.color.custom);
      // The look starts from the defaults: the blur is gone.
      expect(settings.filters.blur).toBe(DEFAULT_SETTINGS.filters.blur);
    },
  );

  it("has unique ids", () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
  });

  it("saves a look without the scale and applies it at the current one", () => {
    const saved = { id: "a", name: "Mine", code: presetCode(current) };
    const applied = savedPresetSettings(saved, {
      ...DEFAULT_SETTINGS,
      scale: 0.25,
    });
    // The code carries no custom palette (it isn't the one in use), so the
    // current one stays.
    expect(applied).toEqual({
      ...current,
      scale: 0.25,
      color: { ...current.color, custom: DEFAULT_SETTINGS.color.custom },
    });
  });

  it("drops saved presets it can't read", () => {
    expect(parseSavedPresets(null)).toEqual([]);
    expect(parseSavedPresets("not json")).toEqual([]);
    expect(parseSavedPresets('{"id":"a"}')).toEqual([]);
    expect(
      parseSavedPresets(
        JSON.stringify([
          { id: "a", name: "Kept", code: "x" },
          { id: "b", name: "  ", code: "x" },
          { id: 3, name: "Bad id", code: "x" },
        ]),
      ),
    ).toEqual([{ id: "a", name: "Kept", code: "x" }]);
    expect(
      savedPresetSettings({ id: "a", name: "Broken", code: "%%" }, current),
    ).toBeNull();
  });
});
