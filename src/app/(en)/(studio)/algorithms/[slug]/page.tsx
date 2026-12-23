import { notFound } from "next/navigation";
import {
  algorithmMetadata,
  AlgorithmPage,
} from "@/components/algorithms/algorithm-page";
import { ALGORITHMS, getAlgorithm } from "@/lib/algorithms";

type Params = { slug: string };
type Props = { params: Promise<Params> };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return ALGORITHMS.map(({ slug }) => ({ slug }));
}

const find = async ({ params }: Props) => getAlgorithm((await params).slug);

export async function generateMetadata(props: Props) {
  const algorithm = await find(props);
  return algorithm ? algorithmMetadata(algorithm, "en") : {};
}

export default async function Page(props: Props) {
  const algorithm = await find(props);
  if (!algorithm) notFound();
  return <AlgorithmPage algorithm={algorithm} locale="en" />;
}
