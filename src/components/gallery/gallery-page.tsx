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
import { LANG, type Locale } from "@/i18n/locale";
import { galleryTexts } from "@/i18n/pages";
import { localePath } from "@/i18n/paths";
import { effectName, EFFECTS } from "@/lib/effects";
import { HUNG_WORKS } from "@/lib/gallery-wall";
import {
  breadcrumbStructuredData,
  pageMetadata,
  websiteData,
} from "@/lib/site";
import { absoluteUrl, siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { isMadeHere, workTitle } from "@/lib/work-guides";
import { workResult, WORKS, worksWith, type Work } from "@/lib/works";

export function galleryMetadata(locale: Locale): Metadata {
  const { title, description } = galleryTexts(locale).index;
  return pageMetadata({ locale, title, description, path: "/gallery" });
}

function structuredData(locale: Locale) {
  const { index: t } = galleryTexts(locale);
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${t.name} | ${siteConfig.name}`,
      url: absoluteUrl(localePath(locale, "/gallery")),
      description: t.description,
      inLanguage: LANG[locale],
      isPartOf: websiteData(locale),
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: HUNG_WORKS.length,
        itemListElement: HUNG_WORKS.map((work, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: absoluteUrl(localePath(locale, `/gallery/${work.slug}`)),
          name: workTitle(work, locale),
          image: absoluteUrl(workResult(work).still),
        })),
      },
    },
    breadcrumbStructuredData(locale, [{ name: t.name, path: "/gallery" }]),
  ];
}

/** Works wider than this for their height take a phone's whole width. */
const LANDSCAPE = 1.2;
const isLandscape = (work: Work) => {
  const { width, height } = workResult(work);
  return width / height > LANDSCAPE;
};

const made = WORKS.filter(isMadeHere).length;

export function GalleryPage({ locale }: { locale: Locale }) {
  const { index: t } = galleryTexts(locale);
  return (
    <>
      <StructuredData data={structuredData(locale)} />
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
              {t.heading}
            </h1>
            <p className="text-body text-fg-muted max-w-2xl">
              {t.text.before}{" "}
              <span className="pointer-coarse:hidden">{t.text.point}</span>{" "}
              {t.text.after}
            </p>
          </header>

          <SectionFilterBar
            label={t.filter}
            all={t.all}
            total={WORKS.length}
            options={EFFECTS.map(({ id }) => {
              const name = effectName(id, locale);
              const count = worksWith(id).length;
              return { id, name, count, status: t.showing(count, name) };
            })}
          />

          <section
            aria-label={t.works}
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
                    locale={locale}
                    work={work}
                    on="wall"
                    heading="h2"
                    eager={index < 4}
                  />
                </FilterItem>
              ))}
              <li className="border-input flex min-w-0 flex-col items-start justify-end gap-5 border border-dashed p-6 max-md:col-span-2 max-md:min-h-60 md:aspect-4/5 md:w-1/4">
                <p className="font-display text-heading text-balance">
                  {t.yours}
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
              {t.sources.title}
            </h2>
            <p className="text-fg-muted max-w-2xl leading-relaxed lg:col-span-8">
              {t.sources.text(made)}
            </p>
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
