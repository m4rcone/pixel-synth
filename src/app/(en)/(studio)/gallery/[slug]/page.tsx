import { notFound } from "next/navigation";
import { workMetadata, WorkPage } from "@/components/gallery/work-page";
import { getWork, WORKS } from "@/lib/works";

type Params = { slug: string };
type Props = { params: Promise<Params> };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return WORKS.map(({ slug }) => ({ slug }));
}

const find = async ({ params }: Props) => getWork((await params).slug);

export async function generateMetadata(props: Props) {
  const work = await find(props);
  return work ? workMetadata(work, "en") : {};
}

export default async function Page(props: Props) {
  const work = await find(props);
  if (!work) notFound();
  return <WorkPage work={work} locale="en" />;
}
