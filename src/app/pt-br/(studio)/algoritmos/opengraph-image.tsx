import { algorithmTexts } from "@/i18n/pages";
import { CARD_SIZE } from "@/lib/og-card";
import { algorithmsCard } from "@/lib/og-pages";

export const alt = algorithmTexts("pt-br").index.card.alt;
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return algorithmsCard("pt-br");
}
