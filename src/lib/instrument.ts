/**
 * The landing instrument's tuning: a few of the editor's adjustments, laid
 * over the look its steppers pick. This file only names them, so the
 * landing's own script stays small; what renders them is
 * instrument-engine.ts, which the instrument loads on the first touch.
 */

/** The adjustments, as the editor's settings hold them. */
export type Tuning = {
  contrast: number;
  brightness: number;
  edges: number;
  invert: boolean;
};

/** The editor's defaults: a look as its pre-rendered picture shows it. */
export const NEUTRAL_TUNING: Tuning = {
  contrast: 0,
  brightness: 1,
  edges: 0,
  invert: false,
};

/**
 * The sliders, with the editor's names and ranges (a unit test compares
 * them). `zero` is the value shown as 0.00: brightness is centered on it,
 * as in the editor.
 */
export const TUNING_SLIDERS = [
  { key: "contrast", label: "Contrast", min: -1, max: 1, zero: 0 },
  { key: "brightness", label: "Brightness", min: 0, max: 2, zero: 1 },
  { key: "edges", label: "Edges", min: 0, max: 1, zero: 0 },
] as const satisfies readonly {
  key: Exclude<keyof Tuning, "invert">;
  label: string;
  min: number;
  max: number;
  zero: number;
}[];

export type TuningSlider = (typeof TUNING_SLIDERS)[number];

/** A slider's value as its readout shows it: two decimals, like the editor's. */
export const tuningReadout = (slider: TuningSlider, value: number) => {
  const shown = (value - slider.zero).toFixed(2);
  // No "-0.00".
  return Number(shown) === 0 ? "0.00" : shown;
};

export const isNeutral = (tuning: Tuning) =>
  tuning.contrast === NEUTRAL_TUNING.contrast &&
  tuning.brightness === NEUTRAL_TUNING.brightness &&
  tuning.edges === NEUTRAL_TUNING.edges &&
  tuning.invert === NEUTRAL_TUNING.invert;

/** What a tuning changes, in words, for the picture's description. */
export function describeTuning(tuning: Tuning) {
  const parts: string[] = TUNING_SLIDERS.filter(
    (slider) => tuning[slider.key] !== NEUTRAL_TUNING[slider.key],
  ).map(
    (slider) =>
      `${slider.label.toLowerCase()} ${tuningReadout(slider, tuning[slider.key])}`,
  );
  if (tuning.invert) parts.push("inverted");
  return parts.join(", ");
}
