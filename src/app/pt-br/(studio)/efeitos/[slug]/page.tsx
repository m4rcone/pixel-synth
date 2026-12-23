import { notFound } from "next/navigation";
import { effectMetadata, EffectPage } from "@/components/effects/effect-page";
import { effectBySlug, EFFECTS, effectSlug } from "@/lib/effects";

type Params = { slug: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return EFFECTS.map(({ id }) => ({ slug: effectSlug(id, "pt-br") }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}) {
  const effect = effectBySlug((await params).slug, "pt-br");
  return effect ? effectMetadata(effect.id, "pt-br") : {};
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const effect = effectBySlug((await params).slug, "pt-br");
  if (!effect) notFound();
  return <EffectPage effect={effect} locale="pt-br" />;
}
