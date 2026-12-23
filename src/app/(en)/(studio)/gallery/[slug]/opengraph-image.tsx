import { galleryTexts } from "@/i18n/pages";
import { getWork, WORKS } from "@/lib/works";
import { CARD_SIZE } from "@/lib/og-card";
import { workPageCard } from "@/lib/og-pages";

export const alt = galleryTexts("en").cardAlt;
export const size = CARD_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return WORKS.map(({ slug }) => ({ slug }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const work = getWork((await params).slug)!;
  return workPageCard(work, "en");
}
