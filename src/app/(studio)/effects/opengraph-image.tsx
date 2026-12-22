import { EFFECTS } from "@/lib/effects";
import { getEffectGuide } from "@/lib/effect-guides";
import { CARD_SIZE, renderCard } from "@/lib/og-card";
import { getWorkGuide } from "@/lib/work-guides";
import { getWork, workResult } from "@/lib/works";

export const alt = `${EFFECTS.length} pictures, each made with one of the effects`;
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderCard({
    title: "Photo effects",
    text: "Halftone, risograph, CMYK, 1-bit, pixel art, ASCII, engraving and GIFs.",
    pictures: EFFECTS.map(({ id }) => {
      const { work } = getEffectGuide(id).cover;
      const { still, width, height } = workResult(getWork(work)!);
      return { src: still, width, height, focus: getWorkGuide(work).focus };
    }),
  });
}
