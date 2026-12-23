import { SiteHeader } from "@/components/site-header";

export default function PalettesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader locale="pt-br" current="palettes" />
      {children}
    </>
  );
}
