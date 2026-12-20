import {
  ALGORITHMS,
  getAlgorithm,
  getCategoryName,
  previewLook,
} from "@/lib/algorithms";
import { OG_SIZE, renderOgImage } from "@/lib/og-image";

export const alt = "A CRT terminal rendered with this dithering algorithm";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return ALGORITHMS.map(({ slug }) => ({ slug }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const algorithm = getAlgorithm((await params).slug)!;
  return renderOgImage({
    // The page's eyebrow: family and year.
    eyebrow: [getCategoryName(algorithm.category), algorithm.year]
      .filter(Boolean)
      .join(" · "),
    title: algorithm.shortName,
    // The first sentence of the catalog description.
    subtitle: algorithm.description.split(/(?<=\.) /)[0],
    image: algorithm.preview,
    caption: `${algorithm.shortName} · ${previewLook(algorithm)}`,
  });
}
