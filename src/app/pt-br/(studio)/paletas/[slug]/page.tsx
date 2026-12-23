import { notFound } from "next/navigation";
import {
  paletteMetadata,
  PalettePage,
} from "@/components/palettes/palette-page";
import { slugFrom, slugIn } from "@/i18n/paths";
import { getPaletteGuide, PALETTE_GUIDES } from "@/lib/palette-guides";

type Params = { slug: string };
type Props = { params: Promise<Params> };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return PALETTE_GUIDES.map(({ slug }) => ({
    slug: slugIn("pt-br", `/palettes/${slug}`),
  }));
}

const find = async ({ params }: Props) =>
  getPaletteGuide(slugFrom("pt-br", "/palettes", (await params).slug), "pt-br");

export async function generateMetadata(props: Props) {
  const guide = await find(props);
  return guide ? paletteMetadata(guide, "pt-br") : {};
}

export default async function Page(props: Props) {
  const guide = await find(props);
  if (!guide) notFound();
  return <PalettePage guide={guide} locale="pt-br" />;
}
