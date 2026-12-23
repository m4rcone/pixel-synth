import { SiteHeader } from "@/components/site-header";

export default function AlgorithmsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader locale="pt-br" current="algorithms" />
      {children}
    </>
  );
}
