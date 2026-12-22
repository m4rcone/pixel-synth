import { ALGORITHMS } from "@/lib/algorithms";
import { CARD_SIZE, renderCard } from "@/lib/og-card";
import { getWorkGuide } from "@/lib/work-guides";
import { getWork, workResult } from "@/lib/works";

/** Four that differ in color mode and algorithm. */
const SHOWN = ["tiger", "v8", "whiskers", "water-lily"];

export const alt =
  "Four pictures made with the PixelSynth editor: a tiger in 1-bit, a car in CMYK dots, a cat in Game Boy greens and a flower in characters";
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderCard({
    title: "Dither any image",
    text: `Open a photo or GIF, pick one of ${ALGORITHMS.length} algorithms, export PNG or GIF. Nothing leaves your device.`,
    pictures: SHOWN.map((slug) => {
      const { still, width, height } = workResult(getWork(slug)!);
      return { src: still, width, height, focus: getWorkGuide(slug).focus };
    }),
  });
}
