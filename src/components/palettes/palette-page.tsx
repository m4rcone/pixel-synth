import type { Metadata } from "next";
import { ArrowDownToLine } from "lucide-react";
import { ColorTiles, type Tile } from "@/components/color-tiles";
import { CopyButton } from "@/components/copy-button";
import { Cover } from "@/components/cover";
import { CrispPicture } from "@/components/crisp-picture";
import { RichText } from "@/components/faq-list";
import { StripWork } from "@/components/hang";
import { PaletteLinks } from "@/components/library-links";
import { LocaleLink } from "@/components/locale-link";
import { NextPage } from "@/components/next-page";
import { OpenImage, PageDrop } from "@/components/open-image";
import { PageSection, Questions } from "@/components/page-section";
import { paletteAlt, pictureOf } from "@/components/palette-wall";
import { SiteFooter } from "@/components/site-footer";
import { Strip } from "@/components/strip";
import { StructuredData } from "@/components/structured-data";
import { Button } from "@/components/ui/button";
import { focusRing } from "@/components/ui/link-styles";
import { LANG, type Locale } from "@/i18n/locale";
import { paletteTexts, panelTexts } from "@/i18n/pages";
import { localePath } from "@/i18n/paths";
import { relativeLuminance } from "@/lib/editor/color";
import { hexToRgb } from "@/lib/editor/pixels";
import { faqStructuredData } from "@/lib/faq";
import {
  figureHref,
  figureSettings,
  PALETTE_FIGURES,
  paletteExample,
  type PresetId,
} from "@/lib/figures";
import { onFloor } from "@/lib/gallery-wall";
import { lookHref } from "@/lib/look-link";
import { paletteDescription } from "@/lib/palette-descriptions";
import {
  getPaletteGuide,
  gplFile,
  guidePresets,
  hexCodes,
  hexFile,
  PALETTE_GUIDES,
  type PaletteGuide,
} from "@/lib/palette-guides";
import type { PalettePreset } from "@/lib/palettes";
import { breadcrumbStructuredData, pageMetadata } from "@/lib/site";
import { absoluteUrl, pageUpdated, siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { WORKS, workSettings } from "@/lib/works";

export function paletteMetadata(guide: PaletteGuide, locale: Locale): Metadata {
  const { slug, name, description } = guide;
  return pageMetadata({
    locale,
    title: paletteTexts(locale).title(name),
    description,
    path: `/palettes/${slug}`,
  });
}

/** The palette a page is about: the first it shows. */
const mainPalette = (guide: PaletteGuide) => guidePresets(guide)[0].preset;

export function PalettePage({
  guide,
  locale,
}: {
  /** In the page's language. */
  guide: PaletteGuide;
  locale: Locale;
}) {
  const { slug } = guide;
  const t = paletteTexts(locale);
  const main = mainPalette(guide);
  const id = main.id as PresetId;
  const figure = PALETTE_FIGURES[id];
  const tryHref = lookHref(figureSettings(figure), figure);
  const path = `/palettes/${slug}`;
  const heading = t.heading(guide.name);
  const shown = guide.palettes.map((palette) => palette.id);
  const works = onFloor(
    WORKS.filter((work) => {
      const { mode, palette } = workSettings(work).color;
      return mode === "palette" && shown.includes(palette);
    }),
  );
  // The last one wraps around to the first.
  const place = PALETTE_GUIDES.findIndex((other) => other.slug === slug);
  const next = PALETTE_GUIDES[(place + 1) % PALETTE_GUIDES.length];
  const nextId = mainPalette(next).id as PresetId;

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: heading,
      description: guide.description,
      url: absoluteUrl(localePath(locale, path)),
      image: absoluteUrl(figure.src),
      inLanguage: LANG[locale],
      about: { "@type": "Thing", name: t.about(guide.name) },
      isPartOf: {
        "@type": "CollectionPage",
        name: t.index.collection,
        url: absoluteUrl(localePath(locale, "/palettes")),
      },
      author: {
        "@type": "Person",
        name: siteConfig.creator,
        url: siteConfig.links.github,
      },
      dateModified: pageUpdated(path),
    },
    breadcrumbStructuredData(locale, [
      { name: t.index.name, path: "/palettes" },
      { name: guide.name, path },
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
            trail={[{ label: t.index.name, href: "/palettes" }]}
            page={guide.name}
            heading={heading}
            lead={guide.intro}
            actions={
              <>
                <OpenImage href={tryHref}>{t.chooseImage}</OpenImage>
                <Button asChild variant="outline" size="lg">
                  <LocaleLink locale={locale} href={figureHref(figure)}>
                    {t.openThis}
                  </LocaleLink>
                </Button>
              </>
            }
            note={t.note}
          >
            <CrispPicture
              {...pictureOf(id)}
              alt={paletteAlt(id, locale)}
              focus={figure.focus}
              fine
              eager
              className="h-cover"
            />
          </Cover>

          <HexCodes guide={guide} locale={locale} />
          <About guide={guide} locale={locale} />
          <Examples guide={guide} id={id} locale={locale} />
          <Steps
            guide={guide}
            print={main.group === "Print & photo"}
            locale={locale}
          />

          {works.length > 1 && (
            <div className="pt-24 lg:pt-36">
              <Strip id="works-title" title={t.works(guide.name)}>
                {works.map((work) => (
                  <StripWork key={work.slug} locale={locale} work={work} />
                ))}
              </Strip>
            </div>
          )}

          <Questions locale={locale} faq={guide.faq} />
          <PageSection id="related-title" title={t.related}>
            <PaletteLinks
              locale={locale}
              ids={guide.related.map(
                (slug) => mainPalette(getPaletteGuide(slug, locale)!).id,
              )}
            />
          </PageSection>
          <NextPage
            locale={locale}
            label={t.next}
            name={getPaletteGuide(next.slug, locale)!.name}
            line={paletteDescription(nextId, locale)}
            href={`/palettes/${next.slug}`}
            picture={pictureOf(nextId)}
          />
        </article>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}

/** The colors themselves, to read, copy and take home. */
function HexCodes({ guide, locale }: { guide: PaletteGuide; locale: Locale }) {
  const { codes: t } = paletteTexts(locale);
  const { palettes } = panelTexts(locale);
  const presets = guidePresets(guide);
  const title = "font-display text-title";
  return (
    <section aria-labelledby="codes-title" className="pt-20 lg:pt-32">
      {presets.length > 1 && (
        <h2 id="codes-title" className={cn(title, "px-page mb-8 lg:mb-10")}>
          {t.title}
        </h2>
      )}
      <div className="flex flex-col gap-14 lg:gap-20">
        {presets.map(({ preset, heading, names }) => (
          <div key={preset.id}>
            <div className="px-page flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pb-5 lg:pb-6">
              {presets.length > 1 ? (
                <h3 className="font-display text-heading">{heading}</h3>
              ) : (
                <h2 id="codes-title" className={title}>
                  {t.title}
                </h2>
              )}
              <div className="flex flex-wrap gap-2">
                <CopyButton
                  text={hexCodes(preset)}
                  copied={t.copied(preset.colors.length)}
                >
                  {t.copyAll(preset.colors.length)}
                </CopyButton>
                <Download
                  label={t.download}
                  name={`${preset.id}.hex`}
                  text={hexFile(preset)}
                />
                <Download
                  label={t.download}
                  name={`${preset.id}.gpl`}
                  text={gplFile(preset, {
                    name: palettes[preset.id as PresetId],
                    names,
                    color: t.color,
                  })}
                />
              </div>
            </div>
            <ColorTiles
              label={t.list(palettes[preset.id as PresetId])}
              tiles={tilesOf(preset, names)}
            />
          </div>
        ))}
      </div>
      <div className="px-page grid gap-x-6 gap-y-3 pt-6 lg:grid-cols-12">
        <p className="text-fg-muted max-w-3xl leading-relaxed lg:col-span-8">
          {guide.accuracy}
        </p>
        <p className="text-fg-muted text-sm leading-relaxed lg:col-span-4 lg:text-right">
          {t.help}
        </p>
      </div>
    </section>
  );
}

function Download({
  label,
  name,
  text,
}: {
  /** What it does, before the file's extension. */
  label: string;
  name: string;
  text: string;
}) {
  return (
    <Button asChild variant="quiet" size="sm">
      <a
        href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`}
        download={name}
      >
        <ArrowDownToLine aria-hidden="true" />
        <span className="sr-only">{label} </span>
        {name.slice(name.lastIndexOf("."))}
      </a>
    </Button>
  );
}

/** Black reads better than white on a color lighter than this. */
const MIDDLE_LUMINANCE = 0.179;

function tilesOf(preset: PalettePreset, names?: readonly string[]): Tile[] {
  return preset.colors.map((color, index) => {
    const rgb = hexToRgb(color);
    // "Darkest (shade 3)" is a name and a note.
    const [, name = names?.[index], note] =
      names?.[index]?.match(/^(.*) \((.*)\)$/) ?? [];
    return {
      hex: color.toUpperCase(),
      rgb: rgb.join(" "),
      name,
      note,
      light: relativeLuminance(rgb) > MIDDLE_LUMINANCE,
    };
  });
}

/** What they are, beside where they come from. */
function About({ guide, locale }: { guide: PaletteGuide; locale: Locale }) {
  const { facts: t } = paletteTexts(locale);
  const { matches, year: when } = panelTexts(locale);
  const main = mainPalette(guide);
  const { year, hardware, kind = "hardware" } = guide.facts;
  const facts = [
    { label: t.year, value: when(year) },
    { label: t[kind], value: hardware },
    { label: t.colors, value: main.colors.length },
    { label: t.matchBy, value: matches[main.match] },
  ];
  return (
    <section
      aria-labelledby="about-title"
      className="px-page grid gap-x-6 gap-y-10 pt-24 lg:grid-cols-12 lg:pt-36"
    >
      <div className="flex flex-col gap-10 lg:col-span-4">
        <h2 id="about-title" className="font-display text-title text-balance">
          {t.title}
        </h2>
        <dl className="border-line text-label border-t">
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
      </div>
      <div className="flex max-w-2xl flex-col gap-12 lg:col-span-7 lg:col-start-6">
        {guide.sections.map(({ heading, paragraphs }) => (
          <div key={heading} className="flex flex-col gap-4">
            <h3 className="font-display text-heading">{heading}</h3>
            {paragraphs.map((parts, n) => (
              <p key={n} className="text-body text-fg-muted">
                <RichText locale={locale} parts={parts} />
              </p>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/** The page's picture in the same colors, with their dots laid out by others. */
function Examples({
  guide,
  id,
  locale,
}: {
  guide: PaletteGuide;
  id: PresetId;
  locale: Locale;
}) {
  const t = paletteTexts(locale);
  const { algorithms } = panelTexts(locale);
  return (
    <section aria-labelledby="examples-title" className="pt-24 lg:pt-36">
      <h2
        id="examples-title"
        className="font-display text-title px-page mb-10 text-balance lg:mb-14"
      >
        {t.examples}
      </h2>
      <ul className="mx-auto grid max-w-400 grid-cols-2 gap-y-10 lg:grid-cols-4">
        {guide.examples.map((slug) => {
          const { src, width, height, focus } = paletteExample(id, slug);
          return (
            <li key={slug} className="group relative">
              <CrispPicture
                src={src}
                width={width}
                height={height}
                alt={t.exampleAlt(paletteAlt(id, locale), algorithms[slug])}
                focus={focus}
                className="aspect-4/3"
              />
              <h3 className="px-4 pt-3.5 font-medium">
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
              </h3>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Steps({
  guide,
  print,
  locale,
}: {
  guide: PaletteGuide;
  print: boolean;
  locale: Locale;
}) {
  const { steps: t } = paletteTexts(locale);
  const { name, steps } = guide;
  return (
    <section aria-labelledby="steps-title" className="px-page pt-24 lg:pt-36">
      <h2
        id="steps-title"
        className="font-display text-title max-w-3xl text-balance"
      >
        {print ? t.print(name) : t.screen(name)}
      </h2>
      <ol
        className={cn(
          "mt-8 grid gap-x-6 sm:grid-cols-2 lg:mt-12",
          steps.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4",
        )}
      >
        {steps.map((parts, n) => (
          <li
            key={n}
            className="border-line flex gap-x-5 border-t py-5 lg:flex-col lg:gap-y-10"
          >
            <span
              aria-hidden="true"
              className="font-pixel text-title w-9 shrink-0 leading-none"
            >
              {n + 1}
            </span>
            <p className="text-fg-muted leading-relaxed">
              <RichText locale={locale} parts={parts} />
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
