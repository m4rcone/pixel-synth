import { SiteHeader } from "@/components/site-header";

export default function PalettesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader locale="en" current="palettes" />
      {children}
    </>
  );
}
