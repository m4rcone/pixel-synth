import { SiteHeader } from "@/components/site-header";

export default function PalettesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader current="palettes" />
      {children}
    </>
  );
}
