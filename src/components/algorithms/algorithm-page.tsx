import type { Metadata } from "next";
import {
  AlgorithmPseudocode,
  MethodDiagram,
  methodFacts,
} from "@/components/algorithm-method";
import { Compare } from "@/components/compare";
import { Cover } from "@/components/cover";
import { CrispPicture } from "@/components/crisp-picture";
import { RichText } from "@/components/faq-list";
import { StripWork } from "@/components/hang";
import { LocaleLink } from "@/components/locale-link";
import { NextPage } from "@/components/next-page";
import { OpenImage, PageDrop } from "@/components/open-image";
import { PageSection, Questions } from "@/components/page-section";
import { SiteFooter } from "@/components/site-footer";
import { Strip } from "@/components/strip";
import { StructuredData } from "@/components/structured-data";
import { Button } from "@/components/ui/button";
import { focusRing } from "@/components/ui/link-styles";
import type { AlgorithmPagesTexts } from "@/i18n/en/algorithms";
import { LANG, type Locale } from "@/i18n/locale";
import { algorithmTexts, panelTexts, shellTexts } from "@/i18n/pages";
import { localePath } from "@/i18n/paths";
import {
  ALGORITHMS,
  previewPalette,
  type Algorithm,
  type AlgorithmId,
} from "@/lib/algorithms";
import {
  algorithmTexture,
  getGuide,
  type AlgorithmGuide,
} from "@/lib/algorithm-guides";
import { diffusesError, getMethod } from "@/lib/editor/dither";
import { faqStructuredData, type FaqPart } from "@/lib/faq";
import { onFloor } from "@/lib/gallery-wall";
import { breadcrumbStructuredData, pageMetadata } from "@/lib/site";
import { absoluteUrl, pageUpdated, siteConfig } from "@/lib/site-config";
import {
  inCharacters,
  largeSpecimen,
  specimen,
  SPECIMEN_ORIGINAL,
  SPECIMEN_SIZE,
  specimenAlt,
  specimenHref,
} from "@/lib/specimens";
import { cn } from "@/lib/utils";
import { WORKS, workSettings } from "@/lib/works";

export function algorithmMetadata(
  algorithm: Algorithm,
  locale: Locale,
): Metadata {
  const { slug } = algorithm;
  return pageMetadata({
    locale,
    title: algorithmTexts(locale).title(algorithm),
    description: getGuide(slug, locale).description,
    path: `/algorithms/${slug}`,
  });
}

export function AlgorithmPage({
  algorithm,
  locale,
}: {
  algorithm: Algorithm;
  locale: Locale;
}) {
  const { slug, author } = algorithm;
  const t = algorithmTexts(locale);
  const { algorithms } = panelTexts(locale);
  const heading = t.heading(algorithm);
  const guide = getGuide(slug, locale);
  const path = `/algorithms/${slug}`;
  // The last one wraps around to the first.
  const place = ALGORITHMS.indexOf(algorithm);
  const next = ALGORITHMS[(place + 1) % ALGORITHMS.length];
  const works = onFloor(
    WORKS.filter((work) => workSettings(work).algorithm === slug),
  );
  const picture = largeSpecimen(slug);
  // Knoll and Yliluoma only differ from Bayer with a palette: bring it along.
  const palette = previewPalette(algorithm);
  const tryHref = `/editor?${new URLSearchParams({
    algorithm: slug,
    ...(palette && { palette: palette.id }),
  })}`;

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: heading,
      description: guide.description,
      url: absoluteUrl(localePath(locale, path)),
      image: absoluteUrl(specimen(slug)),
      inLanguage: LANG[locale],
      about: {
        "@type": "Thing",
        name: t.fullName(algorithm),
        ...(author && { creator: shellTexts(locale).author(author) }),
      },
      isPartOf: {
        "@type": "CollectionPage",
        name: t.index.collection,
        url: absoluteUrl(localePath(locale, "/algorithms")),
      },
      author: {
        "@type": "Person",
        name: siteConfig.creator,
        url: siteConfig.links.github,
      },
      dateModified: pageUpdated(path),
    },
    breadcrumbStructuredData(locale, [
      { name: t.index.name, path: "/algorithms" },
      { name: t.fullName(algorithm), path },
    ]),
    faqStructuredData(guide.faq),
  ];

  return (
    <>
      <StructuredData data={structuredData} />
      <PageDrop href={tryHref} />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative focus:outline-hidden"
      >
        <article>
          <Cover
            locale={locale}
            trail={[{ label: t.index.name, href: "/algorithms" }]}
            page={algorithms[slug]}
            heading={heading}
            lead={guide.intro}
            actions={
              <>
                <OpenImage href={tryHref}>{t.chooseImage}</OpenImage>
                <Button asChild variant="outline" size="lg">
                  <LocaleLink
                    locale={locale}
                    href={specimenHref(slug, picture.width)}
                  >
                    {t.openThis}
                  </LocaleLink>
                </Button>
              </>
            }
            note={t.note}
          >
            <Compare
              original={{ src: SPECIMEN_ORIGINAL, alt: t.original }}
              result={{ src: picture.src, alt: specimenAlt(slug, locale) }}
              width={picture.width}
              height={picture.height}
              fine={inCharacters(slug)}
              focus={{ x: 0.3, y: 0.18 }}
              start={34}
              sizes="(width >= 64rem) 75vw, 100vw"
              className="h-cover"
            />
          </Cover>

          <Method algorithm={algorithm} guide={guide} locale={locale} />
          <Use guide={guide} locale={locale} />
          <Neighbors guide={guide} locale={locale} />

          {works.length > 1 && (
            <div className="pt-24 lg:pt-36">
              <Strip id="works-title" title={t.works(algorithms[slug])}>
                {works.map((work) => (
                  <StripWork key={work.slug} locale={locale} work={work} />
                ))}
              </Strip>
            </div>
          )}

          <Questions locale={locale} faq={guide.faq} />
          <NextPage
            locale={locale}
            label={t.next}
            name={algorithms[next.slug]}
            line={algorithmTexture(next.slug, locale)}
            href={`/algorithms/${next.slug}`}
            picture={{ ...largeSpecimen(next.slug), focus: { y: 0.25 } }}
          />
        </article>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}

/** How it decides each pixel: in words, as a diagram and in code. */
function Method({
  algorithm,
  guide,
  locale,
}: {
  algorithm: Algorithm;
  guide: AlgorithmGuide;
  locale: Locale;
}) {
  const { slug, author, year, category, complexity } = algorithm;
  const { method, facts: t } = algorithmTexts(locale);
  const { families, year: when } = panelTexts(locale);
  const facts = [
    ...(author
      ? [
          {
            label: /&|,|^Various/.test(author) ? t.authors : t.author,
            value: shellTexts(locale).author(author),
          },
        ]
      : []),
    ...(year ? [{ label: t.year, value: when(year) }] : []),
    { label: t.family, value: families[category] },
    ...methodFacts(slug, locale),
    { label: t.complexity, value: t.levels[complexity] },
    { label: t.animation, value: t.looks[animationLook(slug)] },
  ];

  return (
    <section
      aria-labelledby="method-title"
      className="px-page grid gap-x-6 gap-y-10 pt-20 lg:grid-cols-12 lg:pt-32"
    >
      <h2 id="method-title" className="font-display text-title lg:col-span-4">
        {method}
      </h2>
      <div className="flex flex-col gap-5 lg:col-span-7 lg:col-start-6 lg:row-span-2">
        {guide.method.map((paragraph) => (
          <p key={paragraph} className="text-body text-fg-muted max-w-2xl">
            {paragraph}
          </p>
        ))}
      </div>
      <dl className="border-line text-label self-start border-t lg:col-span-4">
        {facts.map(({ label, value }) => (
          <div
            key={label}
            className="border-line flex items-baseline justify-between gap-4 border-b py-2.5"
          >
            <dt className="text-fg-muted font-normal whitespace-nowrap">
              {label}
            </dt>
            <dd className="text-right">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="min-w-0 pt-4 lg:col-span-5 lg:pt-10">
        <MethodDiagram algorithm={slug} locale={locale} />
      </div>
      <div className="min-w-0 pt-4 lg:col-span-7 lg:pt-10">
        <AlgorithmPseudocode algorithm={slug} locale={locale} />
      </div>
    </section>
  );
}

function Use({ guide, locale }: { guide: AlgorithmGuide; locale: Locale }) {
  const { use: t } = algorithmTexts(locale);
  const { bestFor, worksWith, watchOut, animation } = guide.use;
  const rows = [
    [t.bestFor, bestFor],
    [t.worksWith, worksWith],
    [t.watchOut, watchOut],
    [t.animation, animation],
  ] as const;
  return (
    <PageSection id="use-title" title={t.title}>
      <dl className="border-line border-b">
        {rows.map(([label, text]) => (
          <div
            key={label}
            className="border-line grid gap-x-6 gap-y-1.5 border-t py-5 sm:grid-cols-4"
          >
            <dt className="font-medium">{label}</dt>
            <dd className="text-fg-muted leading-relaxed sm:col-span-3">
              <RichText locale={locale} parts={sentence(text)} />
            </dd>
          </div>
        ))}
      </dl>
    </PageSection>
  );
}

/** The same face through it, first, and the ones it is weighed against. */
function Neighbors({
  guide,
  locale,
}: {
  guide: AlgorithmGuide;
  locale: Locale;
}) {
  const { algorithms } = panelTexts(locale);
  return (
    <section aria-labelledby="compare-title" className="pt-24 lg:pt-36">
      <h2
        id="compare-title"
        className="font-display text-title px-page mb-10 lg:mb-14"
      >
        {algorithmTexts(locale).neighbors}
      </h2>
      <ul className="mx-auto grid max-w-400 grid-cols-2 gap-y-10 lg:grid-cols-4">
        {guide.compare.map(({ slug, look }, n) => (
          <li key={slug} className="group relative">
            <CrispPicture
              src={specimen(slug)}
              alt={specimenAlt(slug, locale)}
              {...SPECIMEN_SIZE}
              focus={{ x: 0.25, y: 0.25 }}
              double={!inCharacters(slug)}
              className="aspect-4/5"
            />
            <div className="px-4 pt-3.5">
              <h3 className="font-medium">
                {n === 0 ? (
                  algorithms[slug]
                ) : (
                  <LocaleLink
                    locale={locale}
                    href={`/algorithms/${slug}`}
                    className={cn(
                      "group-hover:underline group-hover:underline-offset-4 after:absolute after:inset-0",
                      focusRing,
                    )}
                  >
                    {algorithms[slug]}
                  </LocaleLink>
                )}
              </h3>
              <p className="text-fg-muted mt-1 text-sm leading-relaxed">
                {look}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** How the dots behave from one frame of a GIF to the next. */
function animationLook(
  slug: AlgorithmId,
): keyof AlgorithmPagesTexts["facts"]["looks"] {
  const method = getMethod(slug);
  // Dot diffusion's error stays near where it came from.
  if (method.kind === "dots") return "locally";
  // An edge right at the bar it has to pass comes and goes.
  if (slug === "edge-ascii") return "mostly";
  return diffusesError(method) ? "flickers" : "still";
}

/** "Medium" from "medium", past an opening quote; "1-bit" stays as it is. */
const capitalize = (text: string) =>
  text.replace(/^[^\p{L}\d]*\p{L}/u, (start) => start.toUpperCase());

/** Guide points begin in lowercase (they follow a label): start a sentence. */
function sentence(parts: readonly FaqPart[]): FaqPart[] {
  const [first, ...rest] = parts;
  return typeof first === "string" ? [capitalize(first), ...rest] : [...parts];
}
