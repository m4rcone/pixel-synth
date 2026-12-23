import { CARD_SIZE, renderCard } from "@/lib/og-card";
import { getWorkGuide } from "@/lib/work-guides";
import { getWork, workResult, WORKS } from "@/lib/works";

/** Four that differ in subject, effect and color. */
const SHOWN = ["tiger", "watermelon", "liquid", "stately-saturn"];

export const alt = "Four pictures from the PixelSynth gallery";
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderCard({
    title: "Gallery",
    text: `${WORKS.length} pictures made with the editor. Open any of them with its settings.`,
    pictures: SHOWN.map((slug) => {
      const work = getWork(slug)!;
      const { still, width, height } = workResult(work);
      return { src: still, width, height, focus: getWorkGuide(slug).focus };
    }),
  });
}
