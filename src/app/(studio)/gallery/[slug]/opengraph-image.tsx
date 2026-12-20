import { OG_SIZE, renderOgImage } from "@/lib/og-image";
import { getWorkGuide } from "@/lib/work-guides";
import { getWork, getWorkCategory, workCard, WORKS } from "@/lib/works";

export const alt = "A work from the gallery, dithered with its recipe";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return WORKS.map(({ slug }) => ({ slug }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const work = getWork((await params).slug)!;
  const guide = getWorkGuide(work.slug)!;
  const card = workCard(work);
  return renderOgImage({
    // The page's eyebrow: kind and license.
    eyebrow: `${getWorkCategory(work.category).singular} · ${guide.license}`,
    title: work.title,
    subtitle: `${guide.by}. Open it in the editor with its settings.`,
    image: card.src,
    imageSize: { width: card.width, height: card.height },
    caption: work.short,
  });
}
