/**
 * The home page's stage: one picture, five ways to draw it, and a couple of
 * the editor's own controls for each. This file only lists them, so the
 * page's script stays small; the settings behind them are in
 * stage-engine.ts, which the page loads with the first touch of a control,
 * and their words come from the page, in its language (i18n/en/home.ts).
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

/** The editor's controls the stage has, each by a name of its own here. */
export type StageControl =
  | "misregister"
  | "contrast"
  | "size"
  | "angle"
  | "displace"
  | "wave"
  | "characters"
  | "output";

export type StageSlider = {
  key: StageControl;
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
  sliders: readonly StageSlider[];
  /** ASCII: the visitor's own words, in place of the character ramp. */
  text?: boolean;
  /** Palettes to try, by the editor's ids: "custom" is the look's own. */
  palettes?: readonly PaletteId[];
};

export const STAGE_LOOKS: readonly StageLook[] = [
  {
    id: "ink",
    sliders: [
      {
        key: "misregister",
        min: 0,
        max: 8,
        step: 1,
        start: 0,
        readout: PIXELS,
      },
      {
        key: "contrast",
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
    sliders: [
      {
        key: "size",
        min: 4,
        max: 64,
        step: 1,
        start: 8,
        readout: PIXELS,
      },
      {
        key: "angle",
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
    sliders: [
      {
        key: "displace",
        min: 0,
        max: 4,
        step: 0.05,
        start: 1.6,
        readout: LINES,
      },
      {
        key: "wave",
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
    sliders: [
      {
        key: "characters",
        min: 1,
        max: 4,
        step: 1,
        start: 1,
        readout: multipleOf(8),
      },
    ],
    text: true,
  },
  {
    id: "pixels",
    sliders: [
      {
        key: "output",
        min: 0,
        max: STAGE_SIZES.length - 1,
        step: 1,
        start: STAGE_SIZES.indexOf(1 / 4),
        readout: OUTPUT_SIZE,
      },
    ],
    palettes: ["custom", "gameboy", "pico8", "cga-cyan-magenta"],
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
    palette: look.palettes?.[0] ?? "custom",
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
