import { algorithmTexts } from "@/i18n/pages";
import { ALGORITHMS, getAlgorithm } from "@/lib/algorithms";
import { CARD_SIZE } from "@/lib/og-card";
import { algorithmCard } from "@/lib/og-pages";

export const alt = algorithmTexts("en").cardAlt;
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
  return algorithmCard(algorithm, "en");
}
