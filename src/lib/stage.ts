/**
 * The home page's stage: one picture, five ways to draw it, and a couple of
 * the editor's own controls for each. This file only names them, so the
 * page's script stays small; the settings behind them are in
 * stage-engine.ts, which the page loads with the first touch of a control.
 * scripts/generate-previews.mjs renders each look as it starts
 * (`stageLook()`), through the same settings (`--stage` for these alone).
 */

import {
  DECIMALS,
  DEGREES,
  LINES,
  multipleOf,
  PERCENT,
  PIXELS,
  type Readout,
} from "@/lib/editor/readouts";
import type { EffectId } from "@/lib/effects";
import type { PaletteId } from "@/lib/palettes";

/**
 * The picture: a whale crossing a full moon, wide enough for any screen.
 * Phones show it at half its size.
 */
export const STAGE_PHOTO = {
  src: "/stage/night-swim.jpg",
  width: 2560,
  height: 576,
} as const;

/** The gallery's work with the same scene, which the editor can open. */
export const STAGE_WORK = "night-swim";

export type StageSlider = {
  key: string;
  /** The control's name in the editor. */
  label: string;
  min: number;
  max: number;
  step: number;
  /** Where the look starts. */
  start: number;
  readout: Readout;
};

/**
 * Output sizes whose pixels are whole on screen, on a phone too: a half of
 * the picture, a quarter, a sixth…
 */
export const STAGE_SIZES = [
  1 / 20,
  1 / 16,
  1 / 12,
  1 / 10,
  1 / 8,
  1 / 6,
  1 / 4,
  1 / 2,
] as const;

const OUTPUT_SIZE: Readout = {
  show: (index) => PERCENT.show(STAGE_SIZES[index]),
  read: (n) => n,
};

export type StageLook = {
  id: "ink" | "dots" | "lines" | "letters" | "pixels";
  /** The effect it is a look of, for its page. */
  effect: EffectId;
  /** What it does, under the headline. */
  line: string;
  sliders: readonly StageSlider[];
  /** ASCII: the visitor's own words, in place of the character ramp. */
  text?: { label: string; placeholder: string };
  /** Palettes to try, by the editor's ids: "custom" is the look's own. */
  palettes?: readonly { id: PaletteId; name: string }[];
};

export const STAGE_LOOKS: readonly StageLook[] = [
  {
    id: "ink",
    effect: "risograph",
    line: "Riso blue, pink and black, dithered with Floyd–Steinberg.",
    sliders: [
      {
        key: "misregister",
        label: "Misregistration",
        min: 0,
        max: 8,
        step: 1,
        start: 0,
        readout: PIXELS,
      },
      {
        key: "contrast",
        label: "Contrast",
        min: -1,
        max: 1,
        step: 0.01,
        start: 0,
        readout: DECIMALS,
      },
    ],
  },
  {
    id: "dots",
    effect: "halftone",
    line: "A halftone screen of round dots, in navy and orange.",
    sliders: [
      {
        key: "size",
        label: "Screen size",
        min: 4,
        max: 64,
        step: 1,
        start: 8,
        readout: PIXELS,
      },
      {
        key: "angle",
        label: "Screen angle",
        min: 0,
        max: 180,
        step: 7.5,
        start: 45,
        readout: DEGREES,
      },
    ],
  },
  {
    id: "lines",
    effect: "engraving",
    line: "A line screen whose lines rise where the picture is brighter.",
    sliders: [
      {
        key: "displace",
        label: "Displacement",
        min: 0,
        max: 4,
        step: 0.05,
        start: 1.6,
        readout: LINES,
      },
      {
        key: "wave",
        label: "Wave",
        min: 0,
        max: 2,
        step: 0.05,
        start: 0,
        readout: LINES,
      },
    ],
  },
  {
    id: "letters",
    effect: "ascii-art",
    line: "ASCII characters picked by tone. Type your own words and it draws with those.",
    sliders: [
      {
        key: "characters",
        label: "Character size",
        min: 1,
        max: 4,
        step: 1,
        start: 1,
        readout: multipleOf(8),
      },
    ],
    text: { label: "Your text", placeholder: "Type your own words" },
  },
  {
    id: "pixels",
    effect: "pixel-art",
    line: "Four colors on a Bayer 4×4 grid, at a quarter of the size.",
    sliders: [
      {
        key: "output",
        label: "Output size",
        min: 0,
        max: STAGE_SIZES.length - 1,
        step: 1,
        start: STAGE_SIZES.indexOf(1 / 4),
        readout: OUTPUT_SIZE,
      },
    ],
    palettes: [
      { id: "custom", name: "Custom" },
      { id: "gameboy", name: "Game Boy" },
      { id: "pico8", name: "PICO-8" },
      { id: "cga-cyan-magenta", name: "CGA" },
    ],
  },
];

export type StageLookId = StageLook["id"];

/** The pixels' own colors, dark to light. */
export const STAGE_COLORS = ["#0B1026", "#2B3BFF", "#FF9EC7", "#FFF4E0"];

/** What a visitor has set on a look: its sliders, text and palette. */
export type StageValues = {
  sliders: Record<string, number>;
  text: string;
  palette: PaletteId;
};

export function stageStart(look: StageLook): StageValues {
  return {
    sliders: Object.fromEntries(
      look.sliders.map(({ key, start }) => [key, start]),
    ),
    text: "",
    palette: look.palettes?.[0].id ?? "custom",
  };
}

/** Whether a look is as it starts: its pre-rendered picture shows it. */
export function isStart(look: StageLook, values: StageValues) {
  const start = stageStart(look);
  return (
    values.text.trim() === "" &&
    values.palette === start.palette &&
    look.sliders.every(({ key }) => values.sliders[key] === start.sliders[key])
  );
}

/** A look's picture as it starts, at its own resolution. */
export function stageLook(id: StageLookId) {
  // The pixels are twice as large as the other looks' dots.
  const across = id === "pixels" ? 4 : 2;
  return {
    src: `/stage/${id}.png`,
    width: STAGE_PHOTO.width / across,
    height: STAGE_PHOTO.height / across,
  };
}
