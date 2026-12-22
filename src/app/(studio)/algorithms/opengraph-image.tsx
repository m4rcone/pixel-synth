import { ALGORITHMS, type AlgorithmId } from "@/lib/algorithms";
import { CARD_SIZE, renderCard } from "@/lib/og-card";
import { specimen, SPECIMEN_SIZE } from "@/lib/specimens";

/** One of each family, and one more of the largest. */
const SHOWN: AlgorithmId[] = [
  "floyd-steinberg",
  "bayer-4-4",
  "halftone",
  "line-screen",
  "atkinson",
  "ascii",
];

export const alt = "One marble bust through six dithering algorithms";
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderCard({
    title: "Dithering algorithms",
    text: `${ALGORITHMS.length} of them on the same face, from error diffusion to ASCII.`,
    pictures: SHOWN.map((id) => ({
      src: specimen(id),
      ...SPECIMEN_SIZE,
      focus: { x: 0.36, y: 0.36 },
    })),
  });
}
