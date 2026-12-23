import { privacyTexts } from "@/i18n/pages";
import { CARD_SIZE } from "@/lib/og-card";
import { privacyCard } from "@/lib/og-pages";

export const alt = privacyTexts("pt-br").card.alt;
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return privacyCard("pt-br");
}
