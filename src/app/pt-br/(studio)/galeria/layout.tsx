import { SiteHeader } from "@/components/site-header";

export default function GalleryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader locale="pt-br" current="gallery" />
      {children}
    </>
  );
}
