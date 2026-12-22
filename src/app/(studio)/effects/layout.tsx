import { SiteHeader } from "@/components/site-header";

export default function EffectsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader current="effects" />
      {children}
    </>
  );
}
