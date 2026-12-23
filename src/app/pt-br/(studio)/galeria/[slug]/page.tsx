import { notFound } from "next/navigation";
import { workMetadata, WorkPage } from "@/components/gallery/work-page";
import { slugFrom, slugIn } from "@/i18n/paths";
import { getWork, WORKS } from "@/lib/works";

type Params = { slug: string };
type Props = { params: Promise<Params> };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return WORKS.map(({ slug }) => ({
    slug: slugIn("pt-br", `/gallery/${slug}`),
  }));
}

const find = async ({ params }: Props) =>
  getWork(slugFrom("pt-br", "/gallery", (await params).slug));

export async function generateMetadata(props: Props) {
  const work = await find(props);
  return work ? workMetadata(work, "pt-br") : {};
}

export default async function Page(props: Props) {
  const work = await find(props);
  if (!work) notFound();
  return <WorkPage work={work} locale="pt-br" />;
}
