import { ALGORITHMS, getAlgorithm } from "@/lib/algorithms";
import { CARD_SIZE, renderCard } from "@/lib/og-card";
import { specimen, SPECIMEN_SIZE } from "@/lib/specimens";

export const alt = "A marble bust dithered with this algorithm";
export const size = CARD_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return ALGORITHMS.map(({ slug }) => ({ slug }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug, shortName, description } = getAlgorithm((await params).slug)!;
  return renderCard({
    title: `${shortName} dithering`,
    // The first sentence of what the catalog says of it.
    text: description.split(/(?<=\.) /)[0],
    pictures: [
      { src: specimen(slug), ...SPECIMEN_SIZE, focus: { x: 0.42, y: 0.4 } },
    ],
  });
}
