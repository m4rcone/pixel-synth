import { effectTexts } from "@/i18n/pages";
import { CARD_SIZE } from "@/lib/og-card";
import { effectsCard } from "@/lib/og-pages";

export const alt = effectTexts("pt-br").index.card.alt;
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return effectsCard("pt-br");
}
