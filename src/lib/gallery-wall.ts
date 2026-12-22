/**
 * How the gallery hangs: works that share a row, row by row. A row is
 * composed for a wall {@link WALL_WIDTH} pixels wide, where every picture is
 * at a whole scale, with {@link WALL_GAP} between them; the CSS (`hung-wall`)
 * shrinks them all alike on a narrower one. Effects and colors change from
 * a row to the next. Unit tests check that every work hangs once and that
 * the rows fit.
 */

import { getWork, workResult, workScale, WORKS, type Work } from "@/lib/works";

export const WALL_WIDTH = 1360;
export const WALL_GAP = 40;

export const WALL_ROWS: readonly (readonly string[])[] = [
  ["free-flight", "open-late"],
  ["safe-harbor", "gazanias"],
  ["meow", "carousel", "mercury"],
  ["liquid", "parked"],
  ["ameyoko", "back-street", "overworld"],
  ["descent", "lion"],
  ["boombox", "house-cat"],
  ["kickflip", "the-great-wave"],
  ["stairway", "long-distance", "night-swim"],
  ["antinoos", "dunes"],
  ["good-seats", "small-wave"],
  ["ridges", "louder"],
  ["croissant-moon", "galleon"],
  ["street-rat", "rearing-horse"],
  ["stately-saturn", "turntable", "earthrise"],
  ["marble", "cafe-racer"],
  ["endgame", "horse-in-motion"],
  ["seashell", "lemons-and-a-pomegranate"],
  ["nikola-tesla", "front-row"],
];

/** Every work, in the order it hangs. */
export const HUNG_WORKS: readonly Work[] = WALL_ROWS.flat().map((slug) => {
  const work = getWork(slug);
  if (!work) throw new Error(`${slug} isn’t in the gallery`);
  return work;
});

/**
 * A work as it hangs: at the scale its page shows it, in a file of its own
 * when that is larger than it is, so that a narrower wall can shrink every
 * picture alike. scripts/generate-previews.mjs makes the enlarged ones.
 */
export function hungPicture(work: Work) {
  const { src, still, width, height } = workResult(work);
  const scale = workScale(work);
  const file = (path: string) =>
    scale === 1 ? path : path.replace(/(\.\w+)$/, "-hung$1");
  return {
    src: file(src),
    still: file(still),
    width: width * scale,
    height: height * scale,
  };
}

/** How much of the wall a row takes, in pixels. */
export const rowWidth = (row: readonly string[]) =>
  row.reduce((sum, slug) => sum + hungPicture(getWork(slug)!).width, 0) +
  WALL_GAP * (row.length - 1);

/**
 * Works for a strip, where pictures stand on one floor line: the tallest
 * goes first, so none of them leaves a hole under the strip's title.
 */
export function onFloor(works: readonly Work[]): Work[] {
  const height = (work: Work) => hungPicture(work).height;
  const tallest = Math.max(...works.map(height));
  const first = works.find((work) => height(work) === tallest);
  return first ? [first, ...works.filter((work) => work !== first)] : [];
}

/** Works the wall leaves out: there should be none. */
export const missingWorks = () =>
  WORKS.filter(({ slug }) => !WALL_ROWS.some((row) => row.includes(slug)));
