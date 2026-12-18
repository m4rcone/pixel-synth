import { SiteHeader } from "@/components/site-header";

export default function PalettesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader current="palettes" />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative focus:outline-hidden"
      >
        {children}
      </main>
    </>
  );
}
