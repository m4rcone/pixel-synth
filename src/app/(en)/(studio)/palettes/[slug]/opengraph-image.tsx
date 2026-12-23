import { paletteTexts } from "@/i18n/pages";
import { getPaletteGuide, PALETTE_GUIDES } from "@/lib/palette-guides";
import { CARD_SIZE } from "@/lib/og-card";
import { paletteCard } from "@/lib/og-pages";

export const alt = paletteTexts("en").cardAlt;
export const size = CARD_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return PALETTE_GUIDES.map(({ slug }) => ({ slug }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const guide = getPaletteGuide((await params).slug, "en")!;
  return paletteCard(guide, "en");
}
