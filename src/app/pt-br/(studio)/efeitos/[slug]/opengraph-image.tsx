import { effectTexts } from "@/i18n/pages";
import { effectBySlug, EFFECTS, effectSlug } from "@/lib/effects";
import { CARD_SIZE } from "@/lib/og-card";
import { effectCard } from "@/lib/og-pages";

export const alt = effectTexts("pt-br").cardAlt;
export const size = CARD_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return EFFECTS.map(({ id }) => ({ slug: effectSlug(id, "pt-br") }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { id } = effectBySlug((await params).slug, "pt-br")!;
  return effectCard(id, "pt-br");
}
