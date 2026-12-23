import {
  galleryMetadata,
  GalleryPage,
} from "@/components/gallery/gallery-page";

export const metadata = galleryMetadata("pt-br");

export default function Page() {
  return <GalleryPage locale="pt-br" />;
}
