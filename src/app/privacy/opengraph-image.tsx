import { getAlgorithm } from "@/lib/algorithms";
import { OG_SIZE, renderOgImage } from "@/lib/og-image";
import { sampleVariant, VARIANT_SIZE } from "@/lib/samples";

const SHOWN = getAlgorithm("floyd-steinberg")!;

export const alt = `The sample sunset dithered to 1-bit with ${SHOWN.name}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOgImage({
    eyebrow: "Privacy",
    title: ["Your images never", "leave your device."],
    subtitle:
      "Every image is processed in your browser. Visits are counted without cookies, Google Analytics only if you accept.",
    image: sampleVariant(SHOWN.slug, "1-bit"),
    imageSize: VARIANT_SIZE,
    caption: `${SHOWN.shortName} · 1-bit`,
  });
}
