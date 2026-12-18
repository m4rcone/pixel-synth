import type { EditorSettings } from "./settings";

/** Longest stem kept from the source's name, in characters. */
const MAX_STEM = 48;

/**
 * The source file's name as a file-name stem: no extension, lowercase,
 * words joined by hyphens ("Beach Photo (2).JPG" → "beach-photo-2").
 * Accents of Latin, Greek and Cyrillic letters go ("São" → "sao"); every
 * script keeps its letters and the marks it spells with ("नमस्ते", "ぶどう").
 * "pixelsynth" when nothing usable is left.
 */
export function fileStem(name: string): string {
  const stem = name
    // An extension: a short run of letters and digits after the last dot
    // ("v1.2 final" has none).
    .replace(/\.[\p{L}\p{N}]{1,5}$/u, "")
    .normalize("NFKD")
    .replace(
      /([\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}])\p{M}+/gu,
      "$1",
    )
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^[-\p{M}]+|-+$/gu, "");
  // Cut between characters as people see them, not inside one.
  const characters = [...new Intl.Segmenter().segment(stem)].map(
    ({ segment }) => segment,
  );
  return (
    characters.slice(0, MAX_STEM).join("").replace(/-+$/, "") || "pixelsynth"
  );
}

/**
 * An export's file name: the source's stem, then what made the look
 * (algorithm, palette or CMYK) and the enlargement, so saves of the same
 * image with other settings never overwrite each other.
 */
export function exportFileName(
  sourceName: string,
  settings: EditorSettings,
  factor: number,
  extension: string,
): string {
  const { mode, palette } = settings.color;
  const look =
    mode === "palette" ? `-${palette}` : mode === "cmyk" ? "-cmyk" : "";
  const size = factor > 1 ? `-${factor}x` : "";
  return `${fileStem(sourceName)}-${settings.algorithm}${look}${size}.${extension}`;
}
