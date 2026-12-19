import type { Metadata } from "next";
import { StructuredData } from "@/components/structured-data";
import { AlgorithmCard } from "@/components/algorithm-card";
import {
  FamilyFilter,
  FamilyFilterBar,
  FamilySection,
} from "@/components/family-filter";
import { SiteFooter } from "@/components/site-footer";
import {
  ALGORITHMS,
  algorithmsByCategory,
  PREVIEW_SIZE,
} from "@/lib/algorithms";
import {
  absoluteUrl,
  breadcrumbStructuredData,
  pageMetadata,
  siteConfig,
} from "@/lib/site";

const description = `Compare ${ALGORITHMS.length} dithering algorithms on one image: Floyd–Steinberg, Atkinson, Bayer, blue noise, halftone and more, each with its kernel or threshold matrix.`;

export const metadata: Metadata = pageMetadata({
  title: "Dithering Algorithms Compared",
  description,
  path: "/algorithms",
});

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Dithering Algorithms | ${siteConfig.name}`,
    url: absoluteUrl("/algorithms"),
    description,
    inLanguage: "en",
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: ALGORITHMS.length,
      itemListElement: ALGORITHMS.map((algorithm, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/algorithms/${algorithm.slug}`),
        name: algorithm.name,
        description: algorithm.description,
        image: absoluteUrl(algorithm.preview),
      })),
    },
  },
  breadcrumbStructuredData([{ name: "Algorithms", path: "/algorithms" }]),
];

export default function AlgorithmsPage() {
  const families = algorithmsByCategory();

  return (
    <>
      <StructuredData data={structuredData} />
      <FamilyFilter>
        <header className="px-page flex flex-col gap-6 pt-14 pb-12 md:pt-20 lg:pb-16">
          <p className="text-eyebrow text-fg-muted">
            Library · {ALGORITHMS.length} algorithms
          </p>
          <h1
            tabIndex={-1}
            className="font-display text-display focus:outline-hidden"
          >
            Dithering algorithms.
          </h1>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <p className="text-body text-fg-muted max-w-xl">
              {ALGORITHMS.length} techniques, each shown on the same specimen: a
              CRT terminal on a checkered table. Compare error diffusion,
              ordered, noise-based and halftone screen dithering before applying
              them in the editor.
            </p>
            <p className="text-readout text-fg-muted">
              Same specimen · {PREVIEW_SIZE} × {PREVIEW_SIZE} px
            </p>
          </div>
        </header>

        <FamilyFilterBar
          total={ALGORITHMS.length}
          families={families.map(({ id, name, algorithms }) => ({
            id,
            name,
            count: algorithms.length,
          }))}
        />

        <div className="px-page flex flex-col gap-20 pt-16 pb-20 lg:gap-28 lg:pt-20 lg:pb-28">
          {families.map((family, index) => (
            <FamilySection
              key={family.id}
              id={family.id}
              className="flex scroll-mt-24 flex-col gap-8 lg:gap-10"
            >
              <div className="border-fg grid gap-4 border-b pb-6 lg:grid-cols-12 lg:items-end lg:gap-8">
                <h2
                  id={`family-${family.id}-heading`}
                  className="flex items-baseline gap-3 lg:col-span-7"
                >
                  <span
                    aria-hidden="true"
                    className="text-readout text-fg-muted"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="font-display text-title">{family.name}</span>
                  <span className="text-readout text-fg-muted">
                    <span className="sr-only">, </span>
                    {family.algorithms.length}
                    <span className="sr-only"> algorithms</span>
                  </span>
                </h2>
                <p className="text-fg-muted leading-relaxed lg:col-span-4 lg:col-start-9">
                  {family.description}
                </p>
              </div>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4 lg:gap-y-14">
                {family.algorithms.map((algorithm, position) => (
                  <li key={algorithm.slug}>
                    <AlgorithmCard
                      algorithm={algorithm}
                      preloadPreview={index === 0 && position < 4}
                    />
                  </li>
                ))}
              </ul>
            </FamilySection>
          ))}
        </div>
      </FamilyFilter>
      <SiteFooter />
    </>
  );
}
