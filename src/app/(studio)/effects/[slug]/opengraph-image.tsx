import { getEffectGuide } from "@/lib/effect-guides";
import { EFFECTS, getEffect } from "@/lib/effects";
import { CARD_SIZE, renderCard } from "@/lib/og-card";
import { recipeColors } from "@/lib/recipe";
import { getWorkGuide } from "@/lib/work-guides";
import { getWork, workResult, workSettings } from "@/lib/works";

export const alt = "A picture made with this effect, and its colors";
export const size = CARD_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return EFFECTS.map(({ id }) => ({ slug: id }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { heading, line, cover } = getEffectGuide(
    getEffect((await params).slug)!.id,
  );
  const work = getWork(cover.work)!;
  const { still, width, height } = workResult(work);
  return renderCard({
    title: heading,
    text: line,
    pictures: [
      { src: still, width, height, focus: getWorkGuide(work.slug).focus },
    ],
    colors: recipeColors(workSettings(work)),
  });
}
