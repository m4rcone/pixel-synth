/**
 * What the slowed-down error diffusion says (components/diffusion-demo.tsx),
 * on the algorithms' library alone.
 */
export const DEMO = {
  /** The switch from one way to share the error to another. */
  kernels: "Error diffusion",
  none: "None",
  /** By the id of each way. */
  notes: {
    "floyd-steinberg":
      "The error’s share for each neighbor: all of it is passed on.",
    atkinson:
      "Six eighths of the error go on, the rest is dropped: lighter, crisper tones.",
    "jarvis-judice-ninke":
      "Twelve neighbors on three rows share the error: smoother, slower.",
    none: "Nothing is passed on: each pixel is rounded alone, and the shading breaks into flat shapes.",
  },
  pixel: "pixel",

  picture: (
    { columns, rows }: { columns: number; rows: number },
    kernel: string,
    done: number,
  ) =>
    `A shaded sphere, ${columns} by ${rows} pixels, dithered with ${kernel}: ${done} of ${columns * rows} pixels done.`,
  play: "Play the scan",
  pause: "Pause the scan",
  scanned: "Pixels scanned",
  place: (row: number, rows: number, pixel: number, columns: number) =>
    `Row ${row} of ${rows}, pixel ${pixel} of ${columns}`,
  finished: (pixels: number) => `All ${pixels} pixels done`,
  brightness: (before: string, after: string) =>
    `Brightness ${before} in, ${after} out`,
};

export type DemoTexts = typeof DEMO;
