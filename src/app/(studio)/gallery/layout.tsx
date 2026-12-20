import { SiteHeader } from "@/components/site-header";

export default function GalleryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader current="gallery" />
      {children}
    </>
  );
}
