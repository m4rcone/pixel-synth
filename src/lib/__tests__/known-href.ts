import { isAlgorithmId } from "@/lib/algorithms";
import { PRESETS } from "@/lib/editor/presets";
import { decodeSettings, SHARE_PARAM } from "@/lib/editor/share";
import { getEffect } from "@/lib/effects";
import type { FaqEntry, FaqPart } from "@/lib/faq";
import { getPaletteGuide } from "@/lib/palette-guides";
import { isPaletteId } from "@/lib/palettes";
import { getWork } from "@/lib/works";

/** Whether an address inside the site leads to something that is there. */
export function isKnownHref(href: string) {
  const { pathname, searchParams, hash } = new URL(href, "https://site.test");
  const [, section, slug] = pathname.split("/");
  switch (section) {
    case "editor":
      return !slug && !hash && editorKnows(searchParams);
    case "effects":
      return !slug || getEffect(slug) !== undefined;
    case "algorithms":
      return slug
        ? isAlgorithmId(slug)
        : !hash || isAlgorithmId(hash.replace("#algorithm-", ""));
    case "palettes":
      return slug
        ? getPaletteGuide(slug, "en") !== undefined
        : !hash || isPaletteId(hash.replace("#palette-", ""));
    case "gallery":
      return !slug || getWork(slug) !== undefined;
    default:
      return pathname === "/" || pathname === "/privacy";
  }
}

const EDITOR_PARAMS: Record<string, (value: string) => boolean> = {
  algorithm: isAlgorithmId,
  palette: isPaletteId,
  preset: (id) => id === "pixel-art" || PRESETS.some((p) => p.id === id),
  sample: (value) => value === "1" || value === "animated",
  work: (slug) => getWork(slug) !== undefined,
  [SHARE_PARAM]: (code) => decodeSettings(code) !== null,
};

const editorKnows = (params: URLSearchParams) =>
  [...params].every(([name, value]) => EDITOR_PARAMS[name]?.(value));

export const linksIn = (parts: readonly FaqPart[]) =>
  parts.flatMap((part) => (typeof part === "string" ? [] : [part.href]));

export const faqLinks = (faq: readonly FaqEntry[]) =>
  faq.flatMap(({ answer }) => linksIn(answer));
