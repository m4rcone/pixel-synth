import { paletteTexts } from "@/i18n/pages";
import { slugFrom, slugIn } from "@/i18n/paths";
import { getPaletteGuide, PALETTE_GUIDES } from "@/lib/palette-guides";
import { CARD_SIZE } from "@/lib/og-card";
import { paletteCard } from "@/lib/og-pages";

export const alt = paletteTexts("pt-br").cardAlt;
export const size = CARD_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return PALETTE_GUIDES.map(({ slug }) => ({
    slug: slugIn("pt-br", `/palettes/${slug}`),
  }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const guide = getPaletteGuide(
    slugFrom("pt-br", "/palettes", (await params).slug),
    "pt-br",
  )!;
  return paletteCard(guide, "pt-br");
}
