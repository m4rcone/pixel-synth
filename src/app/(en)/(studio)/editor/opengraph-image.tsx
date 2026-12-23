import { shellTexts } from "@/i18n/pages";
import { CARD_SIZE } from "@/lib/og-card";
import { editorCard } from "@/lib/og-pages";

export const alt = shellTexts("en").editorPage.card.alt;
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return editorCard("en");
}
