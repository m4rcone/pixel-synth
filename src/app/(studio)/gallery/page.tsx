import type { Metadata } from "next";
import {
  FilterItem,
  SectionFilter,
  SectionFilterBar,
} from "@/components/section-filter";
import { SiteFooter } from "@/components/site-footer";
import { StructuredData } from "@/components/structured-data";
import { WorkCard } from "@/components/work-card";
import {
  absoluteUrl,
  breadcrumbStructuredData,
  pageMetadata,
  siteConfig,
} from "@/lib/site";
import { sourceCounts, spellNumber } from "@/lib/work-guides";
import { WORK_CATEGORIES, workResult, WORKS, worksIn } from "@/lib/works";

const description = `${WORKS.length} public domain paintings, prints, photographs and animations, dithered by PixelSynth: halftone, CMYK, Riso, Game Boy, NES and PICO-8. Open any of them in the editor with its settings.`;

export const metadata: Metadata = pageMetadata({
  title: "Gallery: Dithered Art, Photos and GIFs",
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
      numberOfItems: WORKS.length,
      itemListElement: WORKS.map((work, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/gallery/${work.slug}`),
        name: work.title,
        image: absoluteUrl(workResult(work).still),
      })),
    },
  },
  breadcrumbStructuredData([{ name: "Gallery", path: "/gallery" }]),
];

/** "Thirteen", for the start of a sentence. */
const Spell = (n: number) => {
  const word = spellNumber(n);
  return word[0].toUpperCase() + word.slice(1);
};

export default function GalleryPage() {
  const sources = sourceCounts();
  const open = WORKS.length - sources.drawn;

  return (
    <>
      <StructuredData data={structuredData} />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative focus:outline-hidden"
      >
        <SectionFilter>
          <header className="px-page flex flex-col gap-6 pt-14 pb-12 md:pt-20 lg:pb-16">
            <p className="text-eyebrow text-fg-muted">
              Collection · {WORKS.length} works
            </p>
            <h1
              tabIndex={-1}
              className="font-display text-display focus:outline-hidden"
            >
              Gallery.
            </h1>
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <p className="text-body text-fg-muted max-w-xl">
                {Spell(open)} images from open collections and{" "}
                {spellNumber(sources.drawn)} scene drawn in code, each dithered
                by the editor’s own engine. Open any of them in the editor with
                its settings, then make it yours.
              </p>
              <p className="text-readout text-fg-muted">
                Public domain &amp; CC0 · shown at whole scales
              </p>
            </div>
          </header>

          <SectionFilterBar
            label="Show works"
            total={WORKS.length}
            options={WORK_CATEGORIES.map((category) => {
              const count = worksIn(category.id).length;
              return {
                id: category.id,
                name: category.name,
                count,
                status: `Showing ${count} ${count === 1 ? "work" : "works"}: ${category.name}`,
              };
            })}
            note="Each one opens in the editor with its settings"
          />

          <section
            aria-label="Works"
            className="px-page pt-16 pb-20 lg:pt-20 lg:pb-28"
          >
            <ul className="grid-works">
              {WORKS.map((work, index) => (
                <FilterItem
                  key={work.slug}
                  value={work.category}
                  className="min-w-0"
                >
                  <WorkCard work={work} preload={index < 3} />
                </FilterItem>
              ))}
            </ul>
          </section>
        </SectionFilter>

        <section
          aria-labelledby="sources-heading"
          className="px-page pb-20 lg:pb-28"
        >
          <div className="border-line grid gap-x-10 gap-y-6 border-t pt-8 md:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-4">
              <p className="text-eyebrow text-fg-muted">Sources</p>
              <h2
                id="sources-heading"
                className="font-display text-heading text-balance"
              >
                Open collections, credited on every work.
              </h2>
            </div>
            <p className="text-body text-fg-muted">
              {Spell(sources.met)} works come from The Met’s Open Access
              collection and {spellNumber(sources.cleveland)} from the Cleveland
              Museum of Art’s, both CC0. {Spell(sources.nasa)} come from NASA
              and {spellNumber(sources.commons)} from Wikimedia Commons, in the
              public domain. {Spell(sources.drawn)} was drawn in code for{" "}
              {siteConfig.name}.
            </p>
            <p className="text-body text-fg-muted">
              Each work’s page names the object, links to it and lists its
              recipe: the editor’s own settings, so opening it puts every
              control where the work left it.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
