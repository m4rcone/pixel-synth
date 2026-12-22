import { PALETTE_FIGURES, type PresetId } from "@/lib/figures";
import { CARD_SIZE, renderCard } from "@/lib/og-card";
import {
  getPaletteGuide,
  guidePresets,
  PALETTE_GUIDES,
} from "@/lib/palette-guides";

export const alt = "A picture dithered in this palette, over its colors";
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
  const guide = getPaletteGuide((await params).slug)!;
  const [{ preset }] = guidePresets(guide);
  return renderCard({
    title: `${guide.name} palette`,
    text: `Its ${preset.colors.length} colors, with every hex code, and a free editor that dithers images to them.`,
    pictures: [PALETTE_FIGURES[preset.id as PresetId]],
    colors: preset.colors,
  });
}
