import { algorithmTexts } from "@/i18n/pages";
import { slugFrom, slugIn } from "@/i18n/paths";
import { ALGORITHMS, getAlgorithm } from "@/lib/algorithms";
import { CARD_SIZE } from "@/lib/og-card";
import { algorithmCard } from "@/lib/og-pages";

export const alt = algorithmTexts("pt-br").cardAlt;
export const size = CARD_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return ALGORITHMS.map(({ slug }) => ({
    slug: slugIn("pt-br", `/algorithms/${slug}`),
  }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const algorithm = getAlgorithm(
    slugFrom("pt-br", "/algorithms", (await params).slug),
  )!;
  return algorithmCard(algorithm, "pt-br");
}
