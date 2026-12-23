import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownToLine } from "lucide-react";
import { notFound } from "next/navigation";
import { ColorTiles, type Tile } from "@/components/color-tiles";
import { CopyButton } from "@/components/copy-button";
import { Cover } from "@/components/cover";
import { CrispPicture } from "@/components/crisp-picture";
import { RichText } from "@/components/faq-list";
import { StripWork } from "@/components/hang";
import { PaletteLinks } from "@/components/library-links";
import { NextPage } from "@/components/next-page";
import { OpenImage, PageDrop } from "@/components/open-image";
import { PageSection, Questions } from "@/components/page-section";
import { paletteAlt, pictureOf } from "@/components/palette-wall";
import { SiteFooter } from "@/components/site-footer";
import { Strip } from "@/components/strip";
import { StructuredData } from "@/components/structured-data";
import { Button } from "@/components/ui/button";
import { focusRing } from "@/components/ui/link-styles";
import { getAlgorithm } from "@/lib/algorithms";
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
  paletteGuideTitle,
  type PaletteGuide,
} from "@/lib/palette-guides";
import type { PalettePreset } from "@/lib/palettes";
import { breadcrumbStructuredData, pageMetadata } from "@/lib/site";
import { absoluteUrl, pageUpdated, siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { WORKS, workSettings } from "@/lib/works";

type Params = { slug: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return PALETTE_GUIDES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const guide = getPaletteGuide((await params).slug);
  if (!guide) return {};
  return pageMetadata({
    locale: "en",
    title: paletteGuideTitle(guide),
    description: guide.description,
    path: `/palettes/${guide.slug}`,
  });
}

/** The palette a page is about: the first it shows. */
const mainPalette = (guide: PaletteGuide) => guidePresets(guide)[0].preset;

export default async function PalettePage({
  params,
}: {
  params: Promise<Params>;
}) {
  const guide = getPaletteGuide((await params).slug);
  if (!guide) notFound();

  const main = mainPalette(guide);
  const id = main.id as PresetId;
  const figure = PALETTE_FIGURES[id];
  const tryHref = lookHref(figureSettings(figure), figure);
  const path = `/palettes/${guide.slug}`;
  const heading = `${guide.name} palette`;
  const shown = guide.palettes.map((palette) => palette.id);
  const works = onFloor(
    WORKS.filter((work) => {
      const { mode, palette } = workSettings(work).color;
      return mode === "palette" && shown.includes(palette);
    }),
  );
  // The last one wraps around to the first.
  const place = PALETTE_GUIDES.indexOf(guide);
  const next = PALETTE_GUIDES[(place + 1) % PALETTE_GUIDES.length];
  const nextId = mainPalette(next).id as PresetId;

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: heading,
      description: guide.description,
      url: absoluteUrl(path),
      image: absoluteUrl(figure.src),
      inLanguage: "en",
      about: { "@type": "Thing", name: `${guide.name} color palette` },
      isPartOf: {
        "@type": "CollectionPage",
        name: "Color palettes",
        url: absoluteUrl("/palettes"),
      },
      author: {
        "@type": "Person",
        name: siteConfig.creator,
        url: siteConfig.links.github,
      },
      dateModified: pageUpdated(path),
    },
    breadcrumbStructuredData("en", [
      { name: "Palettes", path: "/palettes" },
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
            locale="en"
            trail={[{ label: "Palettes", href: "/palettes" }]}
            page={guide.name}
            heading={heading}
            lead={guide.intro}
            actions={
              <>
                <OpenImage href={tryHref}>Choose an image</OpenImage>
                <Button asChild variant="outline" size="lg">
                  <Link href={figureHref(figure)}>Open this one</Link>
                </Button>
              </>
            }
            note="It opens in the editor in these colors, and stays on your device."
          >
            <CrispPicture
              {...pictureOf(id)}
              alt={paletteAlt(id, "en")}
              focus={figure.focus}
              fine
              eager
              className="h-cover"
            />
          </Cover>

          <HexCodes guide={guide} />
          <About guide={guide} />
          <Examples guide={guide} id={id} />
          <Steps guide={guide} print={main.group === "Print & photo"} />

          {works.length > 1 && (
            <div className="pt-24 lg:pt-36">
              <Strip id="works-title" title={`Made in ${guide.name} colors`}>
                {works.map((work) => (
                  <StripWork locale="en" key={work.slug} work={work} />
                ))}
              </Strip>
            </div>
          )}

          <Questions locale="en" faq={guide.faq} />
          <PageSection id="related-title" title="Related palettes">
            <PaletteLinks
              locale="en"
              ids={guide.related.map(
                (slug) => mainPalette(getPaletteGuide(slug)!).id,
              )}
            />
          </PageSection>
          <NextPage
            locale="en"
            label="Next palette"
            name={next.name}
            line={paletteDescription(nextId)}
            href={`/palettes/${next.slug}`}
            picture={pictureOf(nextId)}
          />
        </article>
      </main>
      <SiteFooter locale="en" />
    </>
  );
}

/** The colors themselves, to read, copy and take home. */
function HexCodes({ guide }: { guide: PaletteGuide }) {
  const presets = guidePresets(guide);
  const title = "font-display text-title";
  return (
    <section aria-labelledby="codes-title" className="pt-20 lg:pt-32">
      {presets.length > 1 && (
        <h2 id="codes-title" className={cn(title, "px-page mb-8 lg:mb-10")}>
          Hex codes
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
                  Hex codes
                </h2>
              )}
              <div className="flex flex-wrap gap-2">
                <CopyButton
                  text={hexCodes(preset)}
                  copied={`${preset.colors.length} hex codes copied`}
                >
                  Copy all {preset.colors.length}
                </CopyButton>
                <Download name={`${preset.id}.hex`} text={hexFile(preset)} />
                <Download
                  name={`${preset.id}.gpl`}
                  text={gplFile(preset, names)}
                />
              </div>
            </div>
            <ColorTiles name={preset.name} tiles={tilesOf(preset, names)} />
          </div>
        ))}
      </div>
      <div className="px-page grid gap-x-6 gap-y-3 pt-6 lg:grid-cols-12">
        <p className="text-fg-muted max-w-3xl leading-relaxed lg:col-span-8">
          {guide.accuracy}
        </p>
        <p className="text-fg-muted text-sm leading-relaxed lg:col-span-4 lg:text-right">
          Press a color to copy it. The .hex file is Lospec’s format, the .gpl
          one is for GIMP and Aseprite.
        </p>
      </div>
    </section>
  );
}

function Download({ name, text }: { name: string; text: string }) {
  return (
    <Button asChild variant="quiet" size="sm">
      <a
        href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`}
        download={name}
      >
        <ArrowDownToLine aria-hidden="true" />
        <span className="sr-only">Download the </span>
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
function About({ guide }: { guide: PaletteGuide }) {
  const main = mainPalette(guide);
  const { year, hardware, label = "Hardware" } = guide.facts;
  const facts = [
    { label: "Year", value: year },
    { label, value: hardware },
    { label: "Colors", value: main.colors.length },
    {
      label: "Match by",
      value: main.match === "color" ? "Color" : "Brightness",
    },
  ];
  return (
    <section
      aria-labelledby="about-title"
      className="px-page grid gap-x-6 gap-y-10 pt-24 lg:grid-cols-12 lg:pt-36"
    >
      <div className="flex flex-col gap-10 lg:col-span-4">
        <h2 id="about-title" className="font-display text-title text-balance">
          About these colors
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
                <RichText locale="en" parts={parts} />
              </p>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/** The page's picture in the same colors, with their dots laid out by others. */
function Examples({ guide, id }: { guide: PaletteGuide; id: PresetId }) {
  return (
    <section aria-labelledby="examples-title" className="pt-24 lg:pt-36">
      <h2
        id="examples-title"
        className="font-display text-title px-page mb-10 text-balance lg:mb-14"
      >
        The same colors, laid out by four algorithms
      </h2>
      <ul className="mx-auto grid max-w-400 grid-cols-2 gap-y-10 lg:grid-cols-4">
        {guide.examples.map((slug) => {
          const { shortName } = getAlgorithm(slug)!;
          const { src, width, height, focus } = paletteExample(id, slug);
          return (
            <li key={slug} className="group relative">
              <CrispPicture
                src={src}
                width={width}
                height={height}
                alt={`${paletteAlt(id, "en")}, through ${shortName}`}
                focus={focus}
                className="aspect-4/3"
              />
              <h3 className="px-4 pt-3.5 font-medium">
                <Link
                  href={`/algorithms/${slug}`}
                  className={cn(
                    "group-hover:underline group-hover:underline-offset-4 after:absolute after:inset-0",
                    focusRing,
                  )}
                >
                  {shortName}
                </Link>
              </h3>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Steps({ guide, print }: { guide: PaletteGuide; print: boolean }) {
  const { name, steps } = guide;
  return (
    <section aria-labelledby="steps-title" className="px-page pt-24 lg:pt-36">
      <h2
        id="steps-title"
        className="font-display text-title max-w-3xl text-balance"
      >
        {print
          ? `How to give an image a ${name.toLowerCase()} look`
          : `How to turn an image into ${name} art`}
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
              <RichText locale="en" parts={parts} />
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
