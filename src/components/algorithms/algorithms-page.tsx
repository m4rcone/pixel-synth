import type { Metadata } from "next";
import { CrispPicture } from "@/components/crisp-picture";
import { DiffusionDemo } from "@/components/diffusion-demo";
import { RichText } from "@/components/faq-list";
import { LocaleLink } from "@/components/locale-link";
import { OpenImage, PageDrop } from "@/components/open-image";
import { PageSection, Questions } from "@/components/page-section";
import {
  FilterSection,
  SectionFilter,
  SectionFilterBar,
} from "@/components/section-filter";
import { SiteFooter } from "@/components/site-footer";
import { StructuredData } from "@/components/structured-data";
import { focusRing } from "@/components/ui/link-styles";
import { LANG, type Locale } from "@/i18n/locale";
import { algorithmTexts, panelTexts } from "@/i18n/pages";
import { localePath } from "@/i18n/paths";
import {
  ALGORITHMS,
  algorithmsByCategory,
  type AlgorithmId,
} from "@/lib/algorithms";
import { algorithmTexture } from "@/lib/algorithm-guides";
import { faqStructuredData } from "@/lib/faq";
import { fitTitle } from "@/lib/fit-title";
import {
  breadcrumbStructuredData,
  pageMetadata,
  websiteData,
} from "@/lib/site";
import { absoluteUrl, siteConfig } from "@/lib/site-config";
import { specimen, SPECIMEN_SIZE, specimenAlt } from "@/lib/specimens";
import { cn } from "@/lib/utils";

export function algorithmsMetadata(locale: Locale): Metadata {
  const { title, description } = algorithmTexts(locale).index;
  return pageMetadata({ locale, title, description, path: "/algorithms" });
}

function structuredData(locale: Locale) {
  const t = algorithmTexts(locale);
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${t.index.collection} | ${siteConfig.name}`,
      url: absoluteUrl(localePath(locale, "/algorithms")),
      description: t.index.description,
      inLanguage: LANG[locale],
      isPartOf: websiteData(locale),
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: ALGORITHMS.length,
        itemListElement: ALGORITHMS.map((entry, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: absoluteUrl(localePath(locale, `/algorithms/${entry.slug}`)),
          name: t.fullName(entry),
          description: t.descriptions[entry.slug],
          image: absoluteUrl(specimen(entry.slug)),
        })),
      },
    },
    breadcrumbStructuredData(locale, [
      { name: t.index.name, path: "/algorithms" },
    ]),
    faqStructuredData(t.index.faq),
  ];
}

export function AlgorithmsPage({ locale }: { locale: Locale }) {
  const { index: t, families: about } = algorithmTexts(locale);
  const { families: names } = panelTexts(locale);
  const headings = Object.values(names);
  const families = algorithmsByCategory();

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
          <header className="px-page grid gap-x-6 gap-y-6 pt-12 pb-12 md:pt-16 lg:grid-cols-12 lg:items-end lg:pt-20 lg:pb-16">
            <h1
              tabIndex={-1}
              className="font-display text-display text-balance focus:outline-hidden lg:col-span-7"
            >
              {t.heading}
            </h1>
            <div className="flex flex-col items-start gap-6 lg:col-span-5">
              <p className="text-body text-fg-muted max-w-xl">{t.text}</p>
              <OpenImage>{t.open}</OpenImage>
            </div>
          </header>
          <SectionFilterBar
            label={t.filter}
            all={t.all}
            total={ALGORITHMS.length}
            options={families.map(({ id, algorithms }) => ({
              id,
              name: names[id],
              count: algorithms.length,
              status: t.showing(algorithms.length, names[id]),
            }))}
          />
          {/* A column is a quarter of the page, less the text's padding. */}
          {families.map(({ id, algorithms }) => (
            <FilterSection
              key={id}
              id={`family-${id}`}
              value={id}
              className="mx-auto grid max-w-400 scroll-mt-(--header-height) grid-cols-2 pb-10 lg:grid-cols-4"
            >
              {/* A family of two takes a wider cell, so its row is full. */}
              <div
                className={cn(
                  "flex flex-col gap-3 px-4 pt-6 pb-10 lg:gap-4 lg:pt-8 lg:pr-8 lg:pl-(--gutter)",
                  algorithms.length === 2 && "col-span-2",
                )}
              >
                <h2
                  id={`family-${id}-heading`}
                  style={fitTitle(headings, "25vw - var(--gutter) - 2rem")}
                  className="font-display text-heading lg:text-title-fit text-balance"
                >
                  {names[id]}
                </h2>
                <p className="text-fg-muted lg:text-cta max-w-md text-sm leading-relaxed">
                  {about[id]}
                </p>
              </div>
              <ul className="contents">
                {algorithms.map(({ slug }) => (
                  <Specimen key={slug} slug={slug} locale={locale} />
                ))}
              </ul>
            </FilterSection>
          ))}
        </SectionFilter>

        <PageSection id="picks-title" title={t.picks}>
          <dl className="border-line border-b">
            {t.uses.map(({ use, text }) => (
              <div
                key={use}
                className="border-line grid gap-x-6 gap-y-1.5 border-t py-5 sm:grid-cols-3"
              >
                <dt className="font-medium">{use}</dt>
                <dd className="text-fg-muted leading-relaxed sm:col-span-2">
                  <RichText locale={locale} parts={text} />
                </dd>
              </div>
            ))}
          </dl>
        </PageSection>

        <section
          aria-labelledby="demo-title"
          className="px-page pt-24 lg:pt-36"
        >
          <DiffusionDemo>
            <h2 id="demo-title" className="font-display text-title">
              {t.demo.title}
            </h2>
            <p className="text-body text-fg-muted">{t.demo.text}</p>
          </DiffusionDemo>
        </section>

        <Questions locale={locale} faq={t.faq} className="pb-24 lg:pb-36" />
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}

/** The bust through an algorithm. Its anchor is a public URL. */
function Specimen({ slug, locale }: { slug: AlgorithmId; locale: Locale }) {
  return (
    <li
      id={`algorithm-${slug}`}
      className="group relative scroll-mt-(--header-height) pb-8 lg:pb-10"
    >
      <CrispPicture
        src={specimen(slug)}
        alt={specimenAlt(slug, locale)}
        {...SPECIMEN_SIZE}
        focus={{ x: 0.3, y: 0.35 }}
        fine
        className="aspect-4/5"
      />
      <div className="px-4 pt-3.5">
        <h3 className="font-medium">
          <LocaleLink
            locale={locale}
            href={`/algorithms/${slug}`}
            className={cn(
              "group-hover:underline group-hover:underline-offset-4 after:absolute after:inset-0",
              focusRing,
            )}
          >
            {panelTexts(locale).algorithms[slug]}
          </LocaleLink>
        </h3>
        <p className="text-fg-muted mt-1 text-sm leading-relaxed">
          {algorithmTexture(slug, locale)}
        </p>
      </div>
    </li>
  );
}
