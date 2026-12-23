import type { Metadata } from "next";
import { HungWork, hungWidth } from "@/components/hang";
import { OpenImage, PageDrop } from "@/components/open-image";
import {
  FilterItem,
  SectionFilter,
  SectionFilterBar,
} from "@/components/section-filter";
import { SiteFooter } from "@/components/site-footer";
import { StructuredData } from "@/components/structured-data";
import { EFFECTS } from "@/lib/effects";
import { HUNG_WORKS } from "@/lib/gallery-wall";
import { breadcrumbStructuredData, pageMetadata } from "@/lib/site";
import { absoluteUrl, siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { isMadeHere } from "@/lib/work-guides";
import { workResult, WORKS, worksWith, type Work } from "@/lib/works";

const description = `${WORKS.length} pictures made in the PixelSynth editor: halftone, risograph, CMYK, pixel art, ASCII and more. See what each was made from and open it with its settings.`;

export const metadata: Metadata = pageMetadata({
  locale: "en",
  title: "Dithered Art Gallery: Halftone, Riso & ASCII",
  description,
  path: "/gallery",
});

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Gallery | ${siteConfig.name}`,
    url: absoluteUrl("/gallery"),
    description,
    inLanguage: "en",
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: HUNG_WORKS.length,
      itemListElement: HUNG_WORKS.map((work, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/gallery/${work.slug}`),
        name: work.title,
        image: absoluteUrl(workResult(work).still),
      })),
    },
  },
  breadcrumbStructuredData("en", [{ name: "Gallery", path: "/gallery" }]),
];

/** Works wider than this for their height take a phone's whole width. */
const LANDSCAPE = 1.2;
const isLandscape = (work: Work) => {
  const { width, height } = workResult(work);
  return width / height > LANDSCAPE;
};

const made = WORKS.filter(isMadeHere).length;

export default function GalleryPage() {
  return (
    <>
      <StructuredData data={structuredData} />
      <PageDrop />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative focus:outline-hidden"
      >
        <SectionFilter>
          <header className="px-page flex flex-col gap-6 pt-12 pb-10 md:pt-16 lg:pt-20 lg:pb-14">
            <h1
              tabIndex={-1}
              className="font-display text-display focus:outline-hidden"
            >
              Gallery
            </h1>
            <p className="text-body text-fg-muted max-w-2xl">
              {WORKS.length} pictures, all made with the editor.{" "}
              <span className="pointer-coarse:hidden">
                Point at a still one to see what it was made from.
              </span>{" "}
              Each has a page with its settings, and opens in the editor ready
              to change.
            </p>
          </header>

          <SectionFilterBar
            label="Show works by effect"
            total={WORKS.length}
            options={EFFECTS.map(({ id, name: { en: name } }) => {
              const count = worksWith(id).length;
              return {
                id,
                name,
                count,
                status: `Showing ${count} works: ${name}`,
              };
            })}
          />

          <section
            aria-label="Works"
            className="@container/wall px-4 pt-10 pb-24 md:px-10 lg:pt-16 lg:pb-36"
          >
            <ul className="hung-wall">
              {HUNG_WORKS.map((work, index) => (
                <FilterItem
                  key={work.slug}
                  value={work.effect}
                  className={cn(
                    "group hung-work relative min-w-0",
                    isLandscape(work) && "max-md:col-span-2",
                  )}
                  style={hungWidth(work)}
                >
                  <HungWork
                    locale="en"
                    work={work}
                    on="wall"
                    heading="h2"
                    eager={index < 4}
                  />
                </FilterItem>
              ))}
              <li className="border-input flex min-w-0 flex-col items-start justify-end gap-5 border border-dashed p-6 max-md:col-span-2 max-md:min-h-60 md:aspect-4/5 md:w-1/4">
                <p className="font-display text-heading text-balance">
                  This place is for one of yours
                </p>
                <OpenImage size="default" />
              </li>
            </ul>
          </section>
        </SectionFilter>

        <section
          aria-labelledby="sources-title"
          className="px-page pb-24 lg:pb-36"
        >
          <div className="border-line grid gap-x-6 gap-y-4 border-t pt-8 lg:grid-cols-12">
            <h2
              id="sources-title"
              className="font-display text-heading lg:col-span-4"
            >
              Where the pictures come from
            </h2>
            <p className="text-fg-muted max-w-2xl leading-relaxed lg:col-span-8">
              {made} of them started as 3D scenes built for {siteConfig.name},
              many with models that Poly Haven gives away. The others are
              photographs in the public domain or under CC0, from NASA, The Met,
              Wikimedia Commons, StockSnap and rawpixel. Every page credits its
              picture, with a link to the original where there is one.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter locale="en" />
    </>
  );
}
