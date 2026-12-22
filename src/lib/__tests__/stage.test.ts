import { describe, expect, it } from "vitest";
import {
  ASCII_LIMITS,
  FILTER_LIMITS,
  MIN_SCALE,
  MISREGISTER_LIMITS,
  SCREEN_LIMITS,
} from "@/lib/editor/settings";
import { decodeSettings, SHARE_PARAM } from "@/lib/editor/share";
import { getEffect } from "@/lib/effects";
import {
  isStart,
  STAGE_LOOKS,
  STAGE_PHOTO,
  STAGE_SIZES,
  STAGE_WORK,
  stageLook,
  stageStart,
  type StageLook,
} from "@/lib/stage";
import { stageLinks, stageSettings } from "@/lib/stage-engine";
import { getWork } from "@/lib/works";

const lookOf = (id: StageLook["id"]) =>
  STAGE_LOOKS.find((look) => look.id === id)!;

/** What each of the stage's sliders may set, by the editor's own limits. */
const LIMITS: Record<string, { min: number; max: number }> = {
  misregister: MISREGISTER_LIMITS,
  contrast: FILTER_LIMITS.contrast,
  size: SCREEN_LIMITS.size,
  angle: SCREEN_LIMITS.angle,
  displace: SCREEN_LIMITS.displace,
  wave: SCREEN_LIMITS.wave,
  characters: ASCII_LIMITS.size,
  output: { min: 0, max: STAGE_SIZES.length - 1 },
};

describe.each(STAGE_LOOKS)("the stage's $id", (look) => {
  it("runs its sliders as far as the editor's", () => {
    for (const { key, min, max, start } of look.sliders) {
      expect({ key, min, max }).toEqual({
        key,
        min: LIMITS[key].min,
        max: LIMITS[key].max,
      });
      expect(start).toBeGreaterThanOrEqual(min);
      expect(start).toBeLessThanOrEqual(max);
    }
  });

  it("opens in the editor as it stands, at either end of its sliders", () => {
    const start = stageStart(look);
    const at = (end: "min" | "max") => ({
      ...start,
      sliders: Object.fromEntries(
        look.sliders.map((slider) => [slider.key, slider[end]]),
      ),
    });
    for (const values of [start, at("min"), at("max")]) {
      const settings = stageSettings(look, values);
      const { scene, own } = stageLinks(look, values);
      const link = new URL(scene, "https://site.test");
      expect(link.searchParams.get("work")).toBe(STAGE_WORK);
      const shared = decodeSettings(link.searchParams.get(SHARE_PARAM)!);
      expect(shared?.settings).toEqual(settings);

      // The visitor's own image takes the look too, at a size of its own
      // unless the look is made of its pixels.
      const image = new URL(own, "https://site.test");
      expect([...image.searchParams.keys()]).toEqual([SHARE_PARAM]);
      expect(
        decodeSettings(image.searchParams.get(SHARE_PARAM)!)?.settings,
      ).toEqual({
        ...settings,
        scale: look.id === "pixels" ? settings.scale : null,
      });
    }
  });

  it("starts with a picture at the size it is dithered at", () => {
    const { width, height } = stageLook(look.id);
    const { scale } = stageSettings(look, stageStart(look));
    expect(width).toBe(STAGE_PHOTO.width * scale!);
    expect(height).toBe(STAGE_PHOTO.height * scale!);
    expect(getEffect(look.effect)).toBeDefined();
  });
});

describe("the stage", () => {
  it("has a work the editor can open", () => {
    expect(getWork(STAGE_WORK)).toBeDefined();
  });

  it("offers sizes the editor takes, whose pixels are whole on a phone", () => {
    for (const scale of STAGE_SIZES) {
      expect(scale).toBeGreaterThanOrEqual(MIN_SCALE);
      // Shown there at half the photo's size.
      expect(Number((0.5 / scale).toFixed(9)) % 1).toBe(0);
    }
  });

  it("knows a look nobody touched from one they did", () => {
    const letters = lookOf("letters");
    const start = stageStart(letters);
    expect(isStart(letters, start)).toBe(true);
    expect(isStart(letters, { ...start, text: "  " })).toBe(true);
    expect(isStart(letters, { ...start, text: "whale" })).toBe(false);
    expect(isStart(letters, { ...start, sliders: { characters: 2 } })).toBe(
      false,
    );
    const pixels = lookOf("pixels");
    expect(isStart(pixels, { ...stageStart(pixels), palette: "gameboy" })).toBe(
      false,
    );
  });

  it("draws with the words typed, a space between the rounds", () => {
    const letters = lookOf("letters");
    const typed = (text: string) =>
      stageSettings(letters, { ...stageStart(letters), text }).ascii;
    expect(typed("")).toMatchObject({ set: "standard" });
    expect(typed(" água viva ")).toMatchObject({
      set: "text",
      text: "agua viva ",
    });
  });
});
