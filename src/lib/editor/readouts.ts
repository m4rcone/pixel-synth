/**
 * How the panel's values read, both ways: the text beside a slider, and the
 * value a number typed in its place stands for. Visitors type what they
 * read: 55 where it says 55%, -0.2 for a brightness kept as 0.8.
 */
export type Readout = {
  /** A value, as the panel shows it. Never falls as the value grows. */
  show: (value: number) => string;
  /** The value a shown number stands for, as finely as the setting keeps it. */
  read: (shown: number) => number;
};

/** Without the noise of floating point: 0.2 + 1 is 1.2, 55 / 100 is 0.55. */
const round = (value: number, digits: number) => Number(value.toFixed(digits));

export const DECIMALS: Readout = {
  show: (v) => v.toFixed(2),
  read: (n) => round(n, 2),
};

/** Kept around 1, shown around 0: brightness and saturation. */
export const CENTERED: Readout = {
  show: (v) => (v - 1).toFixed(2),
  read: (n) => round(n + 1, 2),
};

/** A share from 0 to 1, shown as a percentage. */
export const PERCENT: Readout = {
  show: (v) => `${Math.round(v * 100)}%`,
  read: (n) => round(n / 100, 2),
};

const whole = (unit: string): Readout => ({
  show: (v) => `${v}${unit}`,
  read: Math.round,
});

export const WHOLE = whole("");
export const PIXELS = whole(" px");
/** A share kept from 0 to 100. */
export const WHOLE_PERCENT = whole("%");

/** A multiple of a height in pixels, shown as that height. */
export const multipleOf = (pixels: number): Readout => ({
  show: (v) => `${v * pixels} px`,
  read: (n) => Math.round(n / pixels),
});

/** Degrees, to a tenth: finer than the slider's steps. */
export const DEGREES: Readout = {
  show: (v) => `${v}°`,
  read: (n) => round(n, 1),
};

/** Line Screen distances are in line spacings, so they scale with it. */
export const LINES: Readout = {
  show: (v) =>
    `${Number.isInteger(v) ? v : v.toFixed(2)} ${v === 1 ? "line" : "lines"}`,
  read: (n) => round(n, 2),
};

/** The number in a text: its unit goes, and a comma is a point. */
export function numberIn(text: string): number | null {
  const found = text
    .replace(/\s/g, "")
    .replace(/[−–]/g, "-")
    .replace(",", ".")
    .match(/-?\d*\.?\d+/);
  return found && Number(found[0]);
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * The value a typed text asks for, brought within the slider's range; null
 * when there is no number in it.
 */
export function typedValue(
  text: string,
  { show, read }: Readout,
  { min, max }: { min: number; max: number },
): number | null {
  const typed = numberIn(text);
  if (typed === null) return null;
  // Within what the ends show first: past them, a scale may have no value
  // (a gamma of 0).
  const shown = clamp(typed, numberIn(show(min))!, numberIn(show(max))!);
  return clamp(read(shown), min, max);
}
