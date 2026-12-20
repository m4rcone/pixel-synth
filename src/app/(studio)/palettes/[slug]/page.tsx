import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDownToLine } from "lucide-react";
import { FaqList, RichText } from "@/components/faq-list";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { PagerLink } from "@/components/pager-link";
import { PaletteCard } from "@/components/palette-card";
import {
  PaletteVariants,
  VariantCompare,
  VariantCopyButton,
  VariantDownload,
  VariantEditorButton,
  VariantEditorLink,
  VariantImage,
  VariantName,
  VariantOnly,
  VariantPicker,
} from "@/components/palette-variants";
import { SiteFooter } from "@/components/site-footer";
import { StructuredData } from "@/components/structured-data";
import { buttonVariants } from "@/components/ui/button";
import { focusRing, textLink } from "@/components/ui/link-styles";
import { getAlgorithm, getCategory } from "@/lib/algorithms";
import { relativeLuminance } from "@/lib/editor/color";
import { hexToRgb } from "@/lib/editor/pixels";
import { faqStructuredData } from "@/lib/faq";
import { paletteDescription } from "@/lib/palette-descriptions";
import {
  getPaletteGuide,
  gplFile,
  guidePresets,
  hexCodes,
  hexFile,
  PALETTE_GUIDES,
  paletteGroupHref,
  paletteGuideTitle,
} from "@/lib/palette-guides";
import { PALETTE_PRESETS, type PalettePreset } from "@/lib/palettes";
import {
  PALETTE_PREVIEW_ALGORITHM,
  PALETTE_PREVIEW_FOCUS,
  PALETTE_PREVIEW_SIZE,
  palettePreview,
  SAMPLE_ORIGINAL,
  sampleVariant,
  VARIANT_SIZE,
} from "@/lib/samples";
import {
  absoluteUrl,
  breadcrumbStructuredData,
  pageMetadata,
  pageUpdated,
  siteConfig,
} from "@/lib/site";
import { cn } from "@/lib/utils";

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
    title: paletteGuideTitle(guide),
    description: guide.description,
    path: `/palettes/${guide.slug}`,
  });
}

/** A value for each preset a page shows, keyed by preset id. */
function perPreset<T>(
  presets: { preset: PalettePreset; names?: readonly string[] }[],
  value: (preset: PalettePreset, names?: readonly string[]) => T,
): Record<string, T> {
  return Object.fromEntries(
    presets.map(({ preset, names }) => [preset.id, value(preset, names)]),
  );
}

const NUMBERS = ["zero", "one", "two", "three", "four", "five", "six"];

export default async function PaletteGuidePage({
  params,
}: {
  params: Promise<Params>;
}) {
  const guide = getPaletteGuide((await params).slug);
  if (!guide) notFound();

  const presets = guidePresets(guide);
  const main = presets[0].preset;
  const print = main.group === "Print & photo";
  const path = `/palettes/${guide.slug}`;
  const heading = `${guide.name} Palette`;
  const previewAlgorithm = getAlgorithm(PALETTE_PREVIEW_ALGORITHM)!;
  const index = PALETTE_GUIDES.findIndex(({ slug }) => slug === guide.slug);
  // The last one wraps around to the first.
  const next = PALETTE_GUIDES[(index + 1) % PALETTE_GUIDES.length];
  const nextGroup = guidePresets(next)[0].preset.group;
  const steps = NUMBERS[guide.steps.length] ?? guide.steps.length;
  const examples = NUMBERS[guide.examples.length] ?? guide.examples.length;
  const related = guide.related.map((slug) => getPaletteGuide(slug)!);

  const hexFiles = perPreset(presets, (preset) => ({
    href: dataUri(hexFile(preset)),
    name: `${preset.id}.hex`,
  }));
  const gplFiles = perPreset(presets, (preset, names) => ({
    href: dataUri(gplFile(preset, names)),
    name: `${preset.id}.gpl`,
  }));
  const copies = perPreset(presets, (preset) => ({
    text: hexCodes(preset),
    copied: `${preset.colors.length} hex codes copied`,
  }));

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: heading,
      description: guide.description,
      url: absoluteUrl(path),
      image: absoluteUrl(palettePreview(main.id)),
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
      publisher: {
        "@type": "Person",
        name: siteConfig.creator,
        url: siteConfig.links.github,
      },
      dateModified: pageUpdated(path, guide.updated),
    },
    breadcrumbStructuredData([
      { name: "Palettes", path: "/palettes" },
      { name: guide.name, path },
    ]),
    faqStructuredData(guide.faq),
  ];

  return (
    <>
      <StructuredData data={structuredData} />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative focus:outline-hidden"
      >
        <PaletteVariants
          variants={presets.map(({ preset }) => ({
            id: preset.id,
            name: preset.name,
          }))}
        >
          <article className="flex flex-col">
            <header className="px-page flex flex-col gap-10 pt-6 pb-12 md:pt-8 xl:pb-14">
              <PageBreadcrumb
                trail={[
                  { label: "Palettes", href: "/palettes" },
                  { label: main.group, href: paletteGroupHref(main.group) },
                ]}
                page={guide.name}
              />
              <div className="flex flex-col gap-8 xl:flex-row xl:items-end xl:justify-between xl:gap-10">
                <div className="flex min-w-0 flex-col gap-6">
                  <p className="text-eyebrow text-fg-muted">
                    {main.group} · {guide.facts.year}
                  </p>
                  <h1
                    tabIndex={-1}
                    className="font-display text-display focus:outline-hidden"
                  >
                    {guide.name}
                  </h1>
                </div>
                <div className="flex flex-col gap-6 xl:w-100 xl:shrink-0">
                  <p className="text-body text-fg-muted max-w-2xl">
                    {guide.intro}
                  </p>
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                      <VariantEditorButton verb="Use" />
                      <VariantDownload
                        files={hexFiles}
                        className={buttonVariants({
                          variant: "outline",
                          size: "lg",
                        })}
                      >
                        <ArrowDownToLine aria-hidden="true" />
                        Download .hex
                      </VariantDownload>
                    </div>
                    <p className="text-readout text-fg-muted">
                      Also as{" "}
                      <VariantDownload files={gplFiles} className={textLink}>
                        .gpl
                      </VariantDownload>{" "}
                      for GIMP and Aseprite
                    </p>
                  </div>
                </div>
              </div>
            </header>

            <div className="px-page flex flex-col gap-6 xl:flex-row xl:gap-8">
              {/* The 480 px preview at 2× where it fits, else cropped at 1× or
                2×: every dot stays square. */}
              <div className="w-full max-w-240 min-w-0 xl:flex-1">
                <VariantCompare
                  crisp
                  grip="round"
                  labels={{
                    before: "Original",
                    after: (
                      <>
                        <VariantName />
                        <span className="max-sm:hidden">
                          {" "}
                          · {previewAlgorithm.shortName}
                        </span>
                      </>
                    ),
                  }}
                  before={{
                    src: SAMPLE_ORIGINAL.src,
                    alt: "The sample image before dithering: a synthwave sunset, a striped sun over mountains and a neon grid",
                  }}
                  after={perPreset(presets, (preset) => ({
                    src: palettePreview(preset.id),
                    alt: `The same sunset dithered to the ${preset.name} palette with ${previewAlgorithm.name}`,
                  }))}
                  width={PALETTE_PREVIEW_SIZE.width}
                  height={PALETTE_PREVIEW_SIZE.height}
                  beforeSizes="(max-width: 1280px) 100vw, 960px"
                />
              </div>

              {/* From xl, a column as tall as the preview. */}
              <section
                aria-labelledby="colors-heading"
                className="grid gap-3 md:grid-cols-2 xl:flex xl:w-72 xl:shrink-0 xl:flex-col"
              >
                <h2 id="colors-heading" className="sr-only">
                  The {guide.name} colors
                </h2>
                <VariantPicker
                  label="Palette shown"
                  className="md:col-start-1 md:row-start-1 md:self-center"
                />
                {presets.map(({ preset, names }) => (
                  <VariantOnly
                    key={preset.id}
                    id={preset.id}
                    className="flex flex-col md:col-span-2 md:row-start-2 xl:flex-1"
                  >
                    <ColorTiles preset={preset} names={names} />
                  </VariantOnly>
                ))}
                <div className="grid grid-cols-2 gap-2 md:col-start-2 md:row-start-1 md:flex md:justify-end xl:grid">
                  <VariantCopyButton texts={copies}>Copy hex</VariantCopyButton>
                  <VariantDownload
                    files={gplFiles}
                    className={buttonVariants({ variant: "quiet", size: "sm" })}
                  >
                    <ArrowDownToLine aria-hidden="true" />
                    <span className="sr-only">Download </span>.gpl
                    <span className="sr-only"> file</span>
                  </VariantDownload>
                </div>
              </section>
            </div>

            <div className="px-page flex flex-col gap-10 pt-12 pb-20 lg:pt-16 lg:pb-28">
              <ul className="border-line grid grid-cols-2 border-y lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
                {guide.stats.map(({ value, label }, position) => (
                  <li
                    key={label}
                    className={cn(
                      "border-line flex flex-col gap-3 py-6 pr-4 sm:py-8",
                      position % 2 === 1 && "border-l pl-4 sm:pl-6",
                      position >= 2 && "max-lg:border-t",
                      position > 0 && "lg:border-l lg:pl-6",
                    )}
                  >
                    <span className="font-pixel text-title font-normal tracking-normal">
                      {value}
                    </span>
                    <span className="text-fg-muted max-w-60 text-sm leading-snug">
                      {label}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="bg-well grid gap-3 rounded-xl p-6 sm:p-8 lg:grid-cols-12 lg:gap-8">
                <h2 className="text-eyebrow text-fg-muted lg:col-span-4">
                  About these values
                </h2>
                <p className="text-cta text-fg-muted leading-6 lg:col-span-8">
                  {guide.accuracy}
                </p>
              </div>
            </div>

            <section
              aria-labelledby="history-heading"
              className="border-line px-page border-t py-20 lg:py-28"
            >
              <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
                <div className="flex flex-col gap-5 lg:col-span-4">
                  <p className="text-eyebrow text-fg-muted">History</p>
                  <h2
                    id="history-heading"
                    className="font-display text-title text-balance"
                  >
                    {guide.headline}
                  </h2>
                </div>
                <div className="flex flex-col gap-12 lg:col-span-7 lg:col-start-6">
                  {guide.sections.map((section) => (
                    <div key={section.heading} className="flex flex-col gap-4">
                      <h3 className="font-display text-heading">
                        {section.heading}
                      </h3>
                      {section.paragraphs.map((paragraph, p) => (
                        <p key={p} className="text-body text-fg-muted">
                          <RichText parts={paragraph} />
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section
              aria-labelledby="steps-heading"
              className="bg-well px-page flex flex-col gap-12 py-20 lg:gap-14 lg:py-28"
            >
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
                <div className="flex flex-col gap-5">
                  <p className="text-eyebrow text-fg-muted">How to</p>
                  <h2
                    id="steps-heading"
                    className="font-display text-title text-balance"
                  >
                    {print
                      ? `The ${guide.name.toLowerCase()} look in ${steps} steps.`
                      : `${guide.name} art in ${steps} steps.`}
                  </h2>
                </div>
                <VariantEditorLink className={`${textLink} self-start text-sm`}>
                  Open the editor with <VariantName /> →
                </VariantEditorLink>
              </div>
              <ol className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
                {guide.steps.map((step, position) => (
                  <li
                    key={position}
                    className="border-fg flex flex-col gap-4 border-t pt-5"
                  >
                    <span
                      aria-hidden="true"
                      className="font-pixel text-heading font-normal tracking-normal"
                    >
                      {String(position + 1).padStart(2, "0")}
                    </span>
                    <p className="text-cta text-fg-muted leading-6">
                      <RichText parts={step} />
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            <section
              aria-labelledby="examples-heading"
              className="px-page flex flex-col gap-12 py-20 lg:gap-14 lg:py-28"
            >
              <div className="grid gap-x-8 gap-y-5 lg:grid-cols-12 lg:items-end">
                <div className="flex flex-col gap-5 lg:col-span-7">
                  <p className="text-eyebrow text-fg-muted">
                    One palette, {examples} algorithms
                  </p>
                  <h2 id="examples-heading" className="font-display text-title">
                    Same colors, {examples} textures.
                  </h2>
                </div>
                <p className="text-body text-fg-muted lg:col-span-4 lg:col-start-9">
                  The sample image in <VariantName /> colors through {examples}{" "}
                  algorithms, at actual size.
                </p>
              </div>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 lg:grid-cols-4">
                {guide.examples.map((slug) => {
                  const algorithm = getAlgorithm(slug)!;
                  return (
                    <li
                      key={slug}
                      className="group relative flex flex-col gap-3.5"
                    >
                      <div className="bg-well aspect-3/2 overflow-hidden">
                        <VariantImage
                          image={perPreset(presets, (preset) => ({
                            src: sampleVariant(slug, preset.id),
                            alt: `The sample sunset dithered to the ${preset.name} palette with ${algorithm.name}`,
                          }))}
                          width={VARIANT_SIZE.width}
                          height={VARIANT_SIZE.height}
                          unoptimized
                          className="pixelated size-full object-none"
                          style={{
                            objectPosition: `${PALETTE_PREVIEW_FOCUS.x * 100}% ${PALETTE_PREVIEW_FOCUS.y * 100}%`,
                          }}
                        />
                      </div>
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                        <h3 className="text-cta font-medium">
                          {/* Stretched over the whole example. */}
                          <Link
                            href={`/algorithms/${slug}`}
                            className={`group-hover:text-fg-strong transition-colors after:absolute after:inset-0 ${focusRing}`}
                          >
                            {algorithm.shortName}
                          </Link>
                        </h3>
                        <p className="text-readout text-fg-muted">
                          {getCategory(algorithm.category).name}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section
              aria-labelledby="related-heading"
              className="border-line px-page flex flex-col gap-12 border-t py-20 lg:gap-14 lg:py-28"
            >
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
                <div className="flex flex-col gap-5">
                  <p className="text-eyebrow text-fg-muted">Related</p>
                  <h2 id="related-heading" className="font-display text-title">
                    {related.every(
                      (other) =>
                        guidePresets(other)[0].preset.group === main.group,
                    )
                      ? print
                        ? "More inks and processes."
                        : "More machines."
                      : "More palettes."}
                  </h2>
                </div>
                <Link
                  href="/palettes"
                  className={`${textLink} self-start text-sm`}
                >
                  All {PALETTE_PRESETS.length} palettes →
                </Link>
              </div>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
                {related.map((other) => {
                  const [{ preset }] = guidePresets(other);
                  return (
                    <li key={other.slug}>
                      <PaletteCard
                        id={preset.id}
                        name={other.name}
                        href={`/palettes/${other.slug}`}
                        meta={`${preset.colors.length} · by ${preset.match}`}
                        description={paletteDescription(preset.id)}
                        colors={preset.colors}
                        preview={{
                          src: palettePreview(preset.id),
                          alt: `The sample image dithered with the ${preset.name} palette`,
                        }}
                      />
                    </li>
                  );
                })}
              </ul>
            </section>

            <section
              aria-labelledby="faq-heading"
              className="border-line px-page border-t py-20 lg:py-28"
            >
              <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
                <div className="flex flex-col gap-5 lg:col-span-4">
                  <p className="text-eyebrow text-fg-muted">FAQ</p>
                  <h2 id="faq-heading" className="font-display text-title">
                    Questions, answered.
                  </h2>
                </div>
                <div className="lg:col-span-7 lg:col-start-6">
                  <FaqList faq={guide.faq} className="max-w-none" />
                </div>
              </div>
            </section>

            <nav
              aria-label="More palettes"
              className="border-line px-page grid border-t sm:grid-cols-2"
            >
              <PagerLink
                href="/palettes"
                caption="← All palettes"
                name={`${PALETTE_PRESETS.length} palettes`}
              />
              <PagerLink
                href={`/palettes/${next.slug}`}
                caption={`Next · ${nextGroup} →`}
                name={next.name}
                alignEnd
              />
            </nav>
          </article>
        </PaletteVariants>
      </main>
      <SiteFooter />
    </>
  );
}

const TILES = {
  // Up to 8: a row each on phones, side by side on tablets, stacked beside
  // the preview from xl, with names, hex and RGB.
  few: {
    list: "grid-cols-1 md:auto-cols-fr md:grid-flow-col md:grid-cols-none xl:auto-rows-fr xl:grid-flow-row xl:grid-cols-1",
    tile: "min-h-16 justify-between gap-3 px-4 py-3 md:min-h-36 md:flex-col xl:min-h-0",
  },
  // Up to 16: two columns, eight across on tablets.
  some: {
    list: "grid-cols-2 md:grid-cols-8 xl:auto-rows-fr xl:grid-cols-2",
    tile: "min-h-16 flex-col justify-between gap-2 px-3 py-2.5 xl:min-h-0",
  },
  // More (the NES): hex codes only.
  many: {
    list: "grid-cols-4 md:grid-cols-9 xl:auto-rows-fr xl:grid-cols-3",
    tile: "min-h-10 items-center px-2.5 py-1.5 xl:min-h-0",
  },
};

/**
 * A palette's colors as tiles, each labeled in black or white, whichever
 * contrasts more with it: always at least 4.5:1.
 */
function ColorTiles({
  preset,
  names,
}: {
  preset: PalettePreset;
  names?: readonly string[];
}) {
  const count = preset.colors.length;
  const size = count <= 8 ? "few" : count <= 16 ? "some" : "many";

  return (
    <ul
      aria-label={`${preset.name} colors`}
      // A hairline keeps dark tiles apart from the page.
      className={cn(
        "outline-line grid flex-1 outline -outline-offset-1",
        TILES[size].list,
      )}
    >
      {preset.colors.map((color, index) => {
        const rgb = hexToRgb(color);
        const [name, note] = splitName(names?.[index]);
        const hex = color.toUpperCase();
        return (
          <li
            key={index}
            // The strong ink is black inside `inverse`, white outside; black
            // wins above a luminance of 0.179.
            className={cn("grid", relativeLuminance(rgb) > 0.179 && "inverse")}
            style={{ backgroundColor: color }}
          >
            <div className={cn("text-fg-strong flex", TILES[size].tile)}>
              {size === "few" ? (
                <>
                  <div className="flex flex-col md:flex-row md:flex-wrap md:items-baseline md:justify-between md:gap-x-3">
                    <span className="text-label">{name}</span>
                    {note && <span className="text-readout">{note}</span>}
                  </div>
                  <div className="flex flex-col items-end md:flex-row md:flex-wrap md:items-baseline md:justify-between md:gap-x-3">
                    <span className="text-readout">{hex}</span>
                    <span className="text-readout">
                      <span className="sr-only">RGB </span>
                      {rgb.join(" ")}
                    </span>
                  </div>
                </>
              ) : size === "some" ? (
                <>
                  <span className="text-label">{name}</span>
                  <span className="flex flex-col">
                    <span className="text-readout">{hex}</span>
                    <span className="text-readout md:max-xl:hidden">
                      <span className="sr-only">RGB </span>
                      {rgb.join(" ")}
                    </span>
                  </span>
                </>
              ) : (
                <>
                  {name && <span className="sr-only">{name} </span>}
                  <span className="text-readout">{hex}</span>
                </>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** "Darkest (shade 3)" → ["Darkest", "shade 3"]. */
function splitName(name?: string): [string | undefined, string | undefined] {
  const match = name?.match(/^(.*) \((.*)\)$/);
  return match ? [match[1], match[2]] : [name, undefined];
}

const dataUri = (text: string) =>
  `data:text/plain;charset=utf-8,${encodeURIComponent(text)}`;
