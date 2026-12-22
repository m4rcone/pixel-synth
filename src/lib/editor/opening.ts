type Size = { width: number; height: number };

/**
 * The box an image opens inside, in pixels: large enough for a photo to
 * read, small enough for a screen to show each of its dots whole. Fit grows
 * in whole steps, and at this height they fill the most of common screens:
 * 1× on a laptop's or a 1080p one, 2× on a sharper laptop's or a 1440p one,
 * 3× and 4× past those.
 */
export const OPENING_BOX = { width: 900, height: 560 } as const;

/** The share of a small screen's canvas an image opens at: a thin margin. */
const SHARE = 0.96;

/**
 * The scale an image opens at, never enlarged: inside {@link OPENING_BOX},
 * or on a small screen, whose canvas has `room` for so many of its pixels,
 * at the size that fills that room in the fewest whole steps that still fit
 * the box. A phone's pixels are too small to see: there a dot takes 2 × 2.
 */
export function openingScale(
  { width, height }: Size,
  room: Size | null = null,
): number {
  let box: Size = OPENING_BOX;
  if (room) {
    const steps = Math.ceil(
      Math.max(room.width / box.width, room.height / box.height),
    );
    box = {
      width: (room.width * SHARE) / steps,
      height: (room.height * SHARE) / steps,
    };
  }
  return Math.min(1, box.width / width, box.height / height);
}
