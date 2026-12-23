import {
  galleryMetadata,
  GalleryPage,
} from "@/components/gallery/gallery-page";

export const metadata = galleryMetadata("en");

export default function Page() {
  return <GalleryPage locale="en" />;
}
