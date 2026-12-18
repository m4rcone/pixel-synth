import type { Metadata } from "next";
import { StructuredData } from "@/components/structured-data";
import { ALGORITHMS } from "@/lib/algorithms";
import {
  absoluteUrl,
  breadcrumbStructuredData,
  pageMetadata,
  siteConfig,
} from "@/lib/site";

const description = `Open a photo or GIF and dither it in your browser: ${ALGORITHMS.length} algorithms, retro palettes, CMYK, filters and PNG or GIF export. Nothing is uploaded.`;

export const metadata: Metadata = pageMetadata({
  title: "Dithering Editor",
  description,
  path: "/editor",
});

const editorStructuredData = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `${siteConfig.name} Editor`,
    url: absoluteUrl("/editor"),
    description,
    applicationCategory: "MultimediaApplication",
    browserRequirements: "Requires a modern web browser",
    operatingSystem: "Web",
    isAccessibleForFree: true,
    image: absoluteUrl(siteConfig.previewImage),
    creator: {
      "@type": "Person",
      name: siteConfig.creator,
      url: siteConfig.links.github,
    },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  },
  breadcrumbStructuredData([{ name: "Editor", path: "/editor" }]),
];

export default function EditorRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <StructuredData data={editorStructuredData} />
      {/* The page lays out its own top bar (with the editor's tools) and main. */}
      {children}
    </>
  );
}
