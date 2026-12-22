type Size = { width: number; height: number };

/**
 * The box an image opens inside, in pixels: large enough for a photo to
 * read, small enough for a screen to show each of its dots whole. Fit grows
 * in whole steps, and at this height they fill the most of common screens:
 * 1× on a laptop's or a 1080p one, 2× on a sharper laptop's or a 1440p one,
 * 3× and 4× past those.
 */
export const OPENING_BOX = { width: 900, height: 560 } as const;

/** The share of a canvas an image made to fill it takes: a thin margin. */
const SHARE = 0.96;

/**
 * The scale an image opens at, never enlarged: inside {@link OPENING_BOX},
 * and inside the canvas that will show it, where that is the smaller one. A
 * dot takes a pixel of the page there, or on a phone, whose canvas would
 * leave too few of them, as many of the screen's as fill it within the box.
 */
export function openingScale(
  { width, height }: Size,
  canvas?: Size & { density: number },
): number {
  const box = Math.min(OPENING_BOX.width / width, OPENING_BOX.height / height);
  if (!canvas) return Math.min(1, box);
  const { density } = canvas;
  // As large as the canvas, a dot to each of the screen's own pixels.
  const full =
    Math.min(canvas.width / width, canvas.height / height) * density * SHARE;
  const dot = Math.min(Math.ceil(full / box), Math.max(1, Math.floor(density)));
  return Math.min(1, box, full / dot);
}
