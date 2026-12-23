import { algorithmTexture } from "@/lib/algorithm-guides";
import { ALGORITHMS, getAlgorithm } from "@/lib/algorithms";
import { CARD_SIZE, renderCard } from "@/lib/og-card";
import { specimen, SPECIMEN_SIZE } from "@/lib/specimens";

export const alt = "A marble bust dithered with this algorithm";
export const size = CARD_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return ALGORITHMS.map(({ slug }) => ({ slug }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const algorithm = getAlgorithm((await params).slug)!;
  const { slug, shortName } = algorithm;
  return renderCard({
    title: `${shortName} dithering`,
    text: `${algorithmTexture(algorithm)}. How it works, and an editor to try it in.`,
    pictures: [
      { src: specimen(slug), ...SPECIMEN_SIZE, focus: { x: 0.42, y: 0.4 } },
    ],
  });
}
