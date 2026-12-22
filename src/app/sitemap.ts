import type { MetadataRoute } from "next";
import { ALGORITHMS } from "@/lib/algorithms";
import { getEffectGuide } from "@/lib/effect-guides";
import { effectHref, EFFECTS } from "@/lib/effects";
import { EFFECT_FIGURES, PALETTE_FIGURES, type PresetId } from "@/lib/figures";
import { guidePresets, PALETTE_GUIDES } from "@/lib/palette-guides";
import { PALETTE_PRESETS } from "@/lib/palettes";
import { absoluteUrl, pageUpdated } from "@/lib/site";
import { specimen } from "@/lib/specimens";
import { STAGE_LOOKS, stageLook } from "@/lib/stage";
import { getWork, workResult, WORKS } from "@/lib/works";

const cover = (slug: string) => workResult(getWork(slug)!).src;

/** Every page a search engine should know, with the pictures it is about. */
export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, images: readonly string[] = []) => ({
    url: absoluteUrl(path),
    lastModified: new Date(pageUpdated(path)),
    ...(images.length > 0 && {
      images: images.map((image) => absoluteUrl(image)),
    }),
  });
  const palettePictures = (presets: readonly { id: string }[]) =>
    presets.map(({ id }) => PALETTE_FIGURES[id as PresetId].src);

  return [
    page(
      "/",
      STAGE_LOOKS.map(({ id }) => stageLook(id).src),
    ),
    page("/editor"),
    page(
      "/effects",
      EFFECTS.map(({ id }) => cover(getEffectGuide(id).cover.work)),
    ),
    ...EFFECTS.map(({ id }) => {
      const guide = getEffectGuide(id);
      return page(effectHref(id), [
        cover(guide.cover.work),
        ...guide.recipes.map(({ figure }) => EFFECT_FIGURES[figure].src),
      ]);
    }),
    page(
      "/algorithms",
      ALGORITHMS.map(({ slug }) => specimen(slug)),
    ),
    ...ALGORITHMS.map(({ slug }) =>
      page(`/algorithms/${slug}`, [specimen(slug)]),
    ),
    page("/palettes", palettePictures(PALETTE_PRESETS)),
    ...PALETTE_GUIDES.map((guide) =>
      page(`/palettes/${guide.slug}`, palettePictures(guidePresets(guide))),
    ),
    page(
      "/gallery",
      WORKS.map((work) => workResult(work).still),
    ),
    ...WORKS.map((work) =>
      page(`/gallery/${work.slug}`, [workResult(work).src]),
    ),
    page("/privacy"),
  ];
}
