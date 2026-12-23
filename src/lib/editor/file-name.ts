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

/** Longest name kept from one the visitor types, in characters. */
const MAX_TYPED = 120;

/**
 * A file name the visitor typed for an export, with the extension added.
 * Kept as typed (case, spaces, any script) minus what file systems refuse:
 * slashes, colons, quotes and the like become hyphens, dots and spaces go
 * from the ends, and so does the extension if they typed it. Null when
 * nothing usable is left.
 */
export function typedFileName(name: string, extension: string): string | null {
  const stem = name
    .replace(/[\\/:*?"<>|\p{Cc}]+/gu, "-")
    .trim()
    .replace(new RegExp(`\\.${extension}$`, "i"), "")
    .replace(/^[\s.]+|[\s.]+$/g, "");
  const characters = [...new Intl.Segmenter().segment(stem)].map(
    ({ segment }) => segment,
  );
  const kept = characters
    .slice(0, MAX_TYPED)
    .join("")
    .replace(/[\s.]+$/, "");
  return kept ? `${kept}.${extension}` : null;
}

/**
 * An export's file name: the source's stem, then what made the look
 * (algorithm, then palette, CMYK or RGB) and the enlargement, so saves of the same
 * image with other settings never overwrite each other. `kind` names what
 * the file holds when its extension doesn't ("plates" for their ZIP).
 */
export function exportFileName(
  sourceName: string,
  settings: EditorSettings,
  factor: number,
  extension: string,
  kind = "",
): string {
  const { mode, palette } = settings.color;
  const look =
    mode === "palette" ? `-${palette}` : mode === "mono" ? "" : `-${mode}`;
  const size = factor > 1 ? `-${factor}x` : "";
  const what = kind ? `-${kind}` : "";
  return `${fileStem(sourceName)}-${settings.algorithm}${look}${size}${what}.${extension}`;
}

/**
 * What the files inside a plates ZIP start with: the ZIP's own name without
 * its extension or the word that says what it holds.
 */
export function platesPrefix(zipName: string) {
  return zipName.replace(/\.zip$/i, "").replace(/-plates$/i, "") || "plate";
}
