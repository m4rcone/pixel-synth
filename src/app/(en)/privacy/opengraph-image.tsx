import { privacyTexts } from "@/i18n/pages";
import { CARD_SIZE } from "@/lib/og-card";
import { privacyCard } from "@/lib/og-pages";

export const alt = privacyTexts("en").card.alt;
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return privacyCard("en");
}
