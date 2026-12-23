import { CARD_SIZE, renderCard } from "@/lib/og-card";
import { recipeColors } from "@/lib/recipe";
import { getWorkGuide, workCaption } from "@/lib/work-guides";
import { getWork, workResult, WORKS, workSettings } from "@/lib/works";

export const alt = "A picture from the PixelSynth gallery and its colors";
export const size = CARD_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return WORKS.map(({ slug }) => ({ slug }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const work = getWork((await params).slug)!;
  const { still, width, height } = workResult(work);
  const { focus } = getWorkGuide(work.slug);
  return renderCard({
    title: work.title,
    text: `${workCaption(work, "en")}.`,
    pictures: [{ src: still, width, height, focus }],
    colors: recipeColors(workSettings(work)),
  });
}
