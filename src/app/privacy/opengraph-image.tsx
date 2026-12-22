import { CARD_SIZE, renderCard } from "@/lib/og-card";
import { getWorkGuide } from "@/lib/work-guides";
import { getWork, workResult } from "@/lib/works";

/** A car under its cover. */
const SHOWN = getWork("parked")!;

export const alt = "A covered car under a street lamp, dithered in 1-bit";
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  const { still, width, height } = workResult(SHOWN);
  return renderCard({
    title: "Your images stay on your device",
    text: "What PixelSynth counts, what your browser keeps, and what never leaves it.",
    pictures: [
      { src: still, width, height, focus: getWorkGuide(SHOWN.slug).focus },
    ],
  });
}
