import { galleryTexts } from "@/i18n/pages";
import { CARD_SIZE } from "@/lib/og-card";
import { galleryCard } from "@/lib/og-pages";

export const alt = galleryTexts("en").index.card.alt;
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return galleryCard("en");
}
