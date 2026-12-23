import { homeTexts } from "@/i18n/pages";
import { CARD_SIZE } from "@/lib/og-card";
import { homeCard } from "@/lib/og-pages";

export const alt = homeTexts("pt-br").card.alt;
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return homeCard("pt-br");
}
