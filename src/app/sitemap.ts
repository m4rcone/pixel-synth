import type { MetadataRoute } from "next";
import { LOCALES } from "@/i18n/locale";
import { isTranslated, languageAlternates, localePath } from "@/i18n/paths";
import { ALGORITHMS } from "@/lib/algorithms";
import { getEffectGuide } from "@/lib/effect-guides";
import { effectHref, EFFECTS } from "@/lib/effects";
import { EFFECT_FIGURES, PALETTE_FIGURES, type PresetId } from "@/lib/figures";
import { guidePresets, PALETTE_GUIDES } from "@/lib/palette-guides";
import { PALETTE_PRESETS } from "@/lib/palettes";
import { absoluteUrl, pageUpdated } from "@/lib/site-config";
import { specimen } from "@/lib/specimens";
import { STAGE_LOOKS, stageLook } from "@/lib/stage";
import { getWork, workResult, WORKS } from "@/lib/works";

const cover = (slug: string) => workResult(getWork(slug)!).src;

/**
 * Every page a search engine should know, with the pictures it is about: in
 * each of its languages, and each with the addresses of the others.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, images: readonly string[] = []) => {
    const languages = languageAlternates(path);
    return LOCALES.filter((locale) => isTranslated(locale, path)).map(
      (locale) => ({
        url: absoluteUrl(localePath(locale, path)),
        lastModified: new Date(pageUpdated(path)),
        ...(languages && {
          alternates: {
            languages: Object.fromEntries(
              Object.entries(languages).map(([language, address]) => [
                language,
                absoluteUrl(address),
              ]),
            ),
          },
        }),
        ...(images.length > 0 && {
          images: images.map((image) => absoluteUrl(image)),
        }),
      }),
    );
  };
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
      EFFECTS.map(({ id }) => cover(getEffectGuide(id, "en").cover.work)),
    ),
    ...EFFECTS.map(({ id }) => {
      const guide = getEffectGuide(id, "en");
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
  ].flat();
}
