import type { MetadataRoute } from "next";
import { ALGORITHMS } from "@/lib/algorithms";
import { guidePresets, PALETTE_GUIDES } from "@/lib/palette-guides";
import { PALETTE_PRESETS } from "@/lib/palettes";
import { GIF_WORKS } from "@/lib/home-works";
import {
  HERO_PHOTO,
  INSTRUMENT_ORIGINAL,
  instrumentVariant,
  palettePreview,
  PIXEL_ART_PREVIEW,
} from "@/lib/samples";
import { ALGORITHM_GUIDES } from "@/lib/algorithm-guides";
import { absoluteUrl, pageUpdated, siteConfig } from "@/lib/site";
import { workResult, WORKS } from "@/lib/works";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = (path: string, own?: string) =>
    new Date(pageUpdated(path, own));

  return [
    {
      url: absoluteUrl("/"),
      lastModified: lastModified("/"),
      images: [
        absoluteUrl(HERO_PHOTO.src),
        absoluteUrl(instrumentVariant("floyd-steinberg", "1-bit")),
        absoluteUrl(INSTRUMENT_ORIGINAL.src),
        ...WORKS.filter((work) =>
          GIF_WORKS.some((slug) => slug === work.slug),
        ).map((work) => absoluteUrl(workResult(work).src)),
        absoluteUrl(siteConfig.previewImage),
      ],
    },
    {
      url: absoluteUrl("/editor"),
      lastModified: lastModified("/editor"),
    },
    {
      url: absoluteUrl("/algorithms"),
      lastModified: lastModified("/algorithms"),
      images: ALGORITHMS.map((algorithm) => absoluteUrl(algorithm.preview)),
    },
    {
      url: absoluteUrl("/palettes"),
      lastModified: lastModified("/palettes"),
      images: [
        absoluteUrl(PIXEL_ART_PREVIEW.src),
        ...PALETTE_PRESETS.map((palette) =>
          absoluteUrl(palettePreview(palette.id)),
        ),
      ],
    },
    {
      url: absoluteUrl("/gallery"),
      lastModified: lastModified("/gallery"),
      images: WORKS.map((work) => absoluteUrl(workResult(work).still)),
    },
    ...WORKS.map((work) => ({
      url: absoluteUrl(`/gallery/${work.slug}`),
      lastModified: lastModified("/gallery"),
      images: [absoluteUrl(workResult(work).src)],
    })),
    ...ALGORITHMS.map((algorithm) => ({
      url: absoluteUrl(`/algorithms/${algorithm.slug}`),
      lastModified: lastModified(
        `/algorithms/${algorithm.slug}`,
        ALGORITHM_GUIDES[algorithm.slug].updated,
      ),
      images: [absoluteUrl(algorithm.preview)],
    })),
    ...PALETTE_GUIDES.map((guide) => ({
      url: absoluteUrl(`/palettes/${guide.slug}`),
      lastModified: lastModified(`/palettes/${guide.slug}`, guide.updated),
      images: guidePresets(guide).map(({ id }) =>
        absoluteUrl(palettePreview(id)),
      ),
    })),
    {
      url: absoluteUrl("/privacy"),
      lastModified: lastModified("/privacy"),
    },
  ];
}
