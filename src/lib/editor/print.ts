import { exportFits } from "./export";

/**
 * A physical size for the image: its printed width. It belongs to the
 * document, not to the look: settings links and saved looks don't carry it.
 */
export const PRINT_UNITS = ["mm", "cm", "in"] as const;

export type PrintUnit = (typeof PRINT_UNITS)[number];

export type PrintSize = { width: number; unit: PrintUnit };

const MILLIMETERS: Record<PrintUnit, number> = { mm: 1, cm: 10, in: 25.4 };

/** Widest and narrowest print a size field accepts, in millimeters. */
export const PRINT_WIDTH_LIMITS = { min: 5, max: 5000 } as const;

export const printWidthMm = ({ width, unit }: PrintSize) =>
  width * MILLIMETERS[unit];

/** A width in millimeters in another unit, rounded as a field shows it. */
export function fromMillimeters(mm: number, unit: PrintUnit) {
  const value = mm / MILLIMETERS[unit];
  const digits = unit === "mm" ? 0 : unit === "cm" ? 1 : 2;
  return Number(value.toFixed(digits));
}

/** The same width in another unit. */
export function convertPrint(print: PrintSize, unit: PrintUnit): PrintSize {
  return { width: fromMillimeters(printWidthMm(print), unit), unit };
}

/** A width as typed, kept inside what a print can be; null when it is none. */
export function clampPrintWidth(width: number, unit: PrintUnit) {
  if (!Number.isFinite(width) || width <= 0) return null;
  const mm = Math.min(
    PRINT_WIDTH_LIMITS.max,
    Math.max(PRINT_WIDTH_LIMITS.min, width * MILLIMETERS[unit]),
  );
  return mm === width * MILLIMETERS[unit] ? width : fromMillimeters(mm, unit);
}

/** Dots per inch of an image `pixels` wide printed at this size. */
export const printDpi = (pixels: number, print: PrintSize) =>
  (pixels * 25.4) / printWidthMm(print);

/** The same density as PNG stores it: whole pixels per meter. */
export const pixelsPerMeter = (pixels: number, print: PrintSize) =>
  Math.max(1, Math.round((pixels * 1000) / printWidthMm(print)));

/** The printed size, in millimeters, of one pixel of an image this wide. */
export const pixelMm = (pixels: number, print: PrintSize) =>
  printWidthMm(print) / pixels;

/**
 * Lines per inch of a halftone screen whose cells are `cell` pixels apart,
 * in an image `pixels` wide: the ruling a print shop asks for.
 */
export const screenLpi = (pixels: number, print: PrintSize, cell: number) =>
  printDpi(pixels, print) / cell;

/** The printed height, in the size's own unit, of an image of this shape. */
export function printHeight(
  { width, height }: { width: number; height: number },
  print: PrintSize,
) {
  return fromMillimeters(
    (printWidthMm(print) * height) / Math.max(1, width),
    print.unit,
  );
}

/**
 * The smallest mark that reliably holds on film, mesh or transfer, in
 * millimeters: a rule of thumb, coarser for textiles than for paper.
 */
export const MIN_DOT_MM = 0.5;

/** Below this a printer resamples the blocks and their edges soften. */
export const MIN_PRINT_DPI = 300;

/** The densities a print export aims at. */
export const PRINT_DPI_TARGETS = [150, 300, 600, 1200] as const;

/**
 * The enlargements a print export offers: for each target density, the
 * smallest whole factor that reaches it at this size (whole factors keep
 * every pixel a crisp block), without the ones too large to save.
 */
export function printFactors(
  { width, height }: { width: number; height: number },
  print: PrintSize,
): { factor: number; dpi: number; target: number }[] {
  const inches = printWidthMm(print) / 25.4;
  const seen = new Set<number>();
  const out: { factor: number; dpi: number; target: number }[] = [];
  for (const target of PRINT_DPI_TARGETS) {
    const factor = Math.max(1, Math.ceil((target * inches) / width - 1e-9));
    if (seen.has(factor) || !exportFits(width, height, factor)) continue;
    seen.add(factor);
    out.push({ factor, dpi: (width * factor) / inches, target });
  }
  return out;
}

/** The print factor to suggest: the first that reaches 300 DPI, else the last. */
export function defaultPrintFactor(
  factors: readonly { factor: number; dpi: number }[],
) {
  return (
    factors.find(({ dpi }) => dpi >= MIN_PRINT_DPI - 0.5) ?? factors.at(-1)
  )?.factor;
}

/** A length in millimeters as a readout shows it: "0.25 mm". */
export function formatMm(mm: number) {
  return `${mm >= 10 ? mm.toFixed(0) : mm >= 1 ? mm.toFixed(1) : mm.toFixed(2)} mm`;
}
