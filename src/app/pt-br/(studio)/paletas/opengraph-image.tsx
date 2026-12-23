import { paletteTexts } from "@/i18n/pages";
import { CARD_SIZE } from "@/lib/og-card";
import { palettesCard } from "@/lib/og-pages";

export const alt = paletteTexts("pt-br").index.card.alt;
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return palettesCard("pt-br");
}
