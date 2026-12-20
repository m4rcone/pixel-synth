import { OG_SIZE, renderOgImage } from "@/lib/og-image";
import { getWork, workCard, WORKS } from "@/lib/works";

/** The work the gallery's card shows. */
const FEATURED = getWork("the-great-wave")!;

export const alt = `${FEATURED.title}, dithered in CMYK halftone, from the gallery`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  const card = workCard(FEATURED);
  return renderOgImage({
    eyebrow: `Collection · ${WORKS.length} works`,
    title: "Gallery.",
    subtitle:
      "Public domain art, photographs and GIFs, dithered. Open any of them in the editor with its settings.",
    image: card.src,
    imageSize: { width: card.width, height: card.height },
    caption: `${FEATURED.title} · ${FEATURED.short}`,
  });
}
