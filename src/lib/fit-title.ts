import type { CSSProperties } from "react";

/** About what a letter of a title takes, in em, tracking included. */
function letterWidth(letter: string): number {
  if (/[iíjlI]/.test(letter)) return 0.25;
  if (/[frt1–-]/.test(letter)) return 0.37;
  if (/[mwMW]/.test(letter)) return 0.85;
  return /\p{Lu}/u.test(letter) ? 0.69 : 0.57;
}

/** How wide the widest word is, in em: a line can break after a dash too. */
export function widestWord(titles: readonly string[]): number {
  const words = titles.flatMap((title) => title.split(/(?<=[–-])|\s/));
  return Math.max(
    ...words.map((word) =>
      [...word].reduce((width, letter) => width + letterWidth(letter), 0),
    ),
  );
}

/**
 * The style of a title in a column beside a picture, for `text-display-fit`
 * and `text-title-fit`: they go no larger than its widest word allows, or
 * "Ostromoukhov" would run over the picture. Titles given together take one
 * size. The `column` is the nearest container, or its width in CSS.
 */
export function fitTitle(
  titles: readonly string[],
  column = "100cqi",
): CSSProperties {
  const em = widestWord(titles).toFixed(2);
  return { "--title-fit": `calc((${column}) / ${em})` } as CSSProperties;
}
