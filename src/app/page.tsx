import { Fragment, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { FaqList } from "@/components/faq-list";
import { AnimatedGifDemo } from "@/components/landing/animated-gif-demo";
import { ColorModes } from "@/components/landing/color-modes";
import { DiffusionDemo } from "@/components/landing/diffusion-demo";
import { DitheredWords } from "@/components/landing/dithered-words";
import { HeroStrip } from "@/components/landing/hero-strip";
import { PrintChapter } from "@/components/landing/print-chapter";
import { ScrollReveal } from "@/components/landing/scroll-reveal";
import { SwatchStrip } from "@/components/landing/swatch-strip";
import {
  HeroInstrument,
  type HeroAlgorithmInfo,
  type HeroPaletteInfo,
} from "@/components/landing/hero-instrument";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StructuredData } from "@/components/structured-data";
import { Button } from "@/components/ui/button";
import { focusRing, textLink } from "@/components/ui/link-styles";
import { WorkPicture } from "@/components/work-picture";
import {
  ALGORITHM_CATEGORIES,
  type AlgorithmCategory,
  ALGORITHMS,
  getAlgorithm,
  getCategory,
} from "@/lib/algorithms";
import { MAX_ANIMATION_FRAMES } from "@/lib/editor/animation-limits";
import { EXPORT_FACTORS } from "@/lib/editor/export";
import {
  MAX_IMAGE_SIZE,
  SUPPORTED_FORMAT_NAMES,
} from "@/lib/editor/load-image";
import { PIXEL_ART_LINK } from "@/lib/editor/pixel-art";
import workPalettes from "@/data/work-palettes.json";
import { faqStructuredData } from "@/lib/faq";
import { BUG_REPORT_URL, FEATURE_IDEA_URL } from "@/lib/feedback";
import {
  EXTRACTED_WORK,
  FAMILY_LEADS,
  FEATURED_PALETTES,
  GIF_WORKS,
  PIXEL_ART_WORK,
} from "@/lib/home-works";
import { HOME_FAQ } from "@/lib/home-faq";
import { POSTER_FIGURE } from "@/lib/home-figures";
import { variantCode } from "@/lib/instrument-engine";
import { paletteHref } from "@/lib/palette-guides";
import {
  getPalettePreset,
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  PALETTE_PRESETS,
} from "@/lib/palettes";
import {
  INSTRUMENT_ORIGINAL,
  INSTRUMENT_VARIANT_PATTERN,
  INSTRUMENT_WORK,
  instrumentVariant,
  VARIANT_ALGORITHMS,
  VARIANT_PALETTES,
  VARIANT_SIZE,
} from "@/lib/samples";
import { absoluteUrl, siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";
import { getWorkGuide, workAlt } from "@/lib/work-guides";
import { getWork, workResult, type Work } from "@/lib/works";

const SAMPLE_LINK = "/editor?sample=1";

/** The number of families, spelled out for the algorithms' title. */
const FAMILY_COUNT =
  ["no", "one", "two", "three", "four", "five", "six"][
    ALGORITHM_CATEGORIES.length
  ] ?? String(ALGORITHM_CATEGORIES.length);

const algorithmName = (slug: string) => getAlgorithm(slug)?.shortName ?? slug;

/** A gallery work the page shows (a unit test checks they exist). */
function work(slug: string): Work {
  const found = getWork(slug);
  if (!found) throw new Error(`${slug} isn't in the gallery`);
  return found;
}

const workHref = (shown: Work) => `/gallery/${shown.slug}`;

const INSTRUMENT_ALGORITHMS: HeroAlgorithmInfo[] = VARIANT_ALGORITHMS.map(
  (id) => ({ id, name: algorithmName(id), code: variantCode(id) }),
);

const INSTRUMENT_PALETTES = VARIANT_PALETTES.map((id): HeroPaletteInfo => {
  const preset = getPalettePreset(id);
  return preset
    ? { id, name: preset.name, colors: preset.colors.length, param: id }
    : { id, name: "1-bit", colors: 2, param: null };
});

const instrumentWork = work(INSTRUMENT_WORK);
const pixelArtWork = work(PIXEL_ART_WORK);
const gifWorks = GIF_WORKS.map(work);
const posterWork = work(POSTER_FIGURE.work);

const MAX_EXPORT_FACTOR = EXPORT_FACTORS.at(-1);

/** Algorithms a family's card lists before "+N more". */
const FAMILY_LISTED = 4;

/** "a, b and c". */
const sentenceList = (items: readonly string[], last = "and") =>
  `${items.slice(0, -1).join(", ")} ${last} ${items.at(-1)}`;

/**
 * The short answers above the FAQ: what it costs, where it runs, what goes
 * in and what comes out. Every number is the editor's own.
 */
const FACTS: [term: string, value: React.ReactNode][] = [
  ["Price", "Free. No account, no watermark."],
  ["Runs in", "Your browser, on a computer or a phone. Nothing to install."],
  [
    "Images in",
    `${sentenceList(SUPPORTED_FORMAT_NAMES)}, up to ${MAX_IMAGE_SIZE} px a side: larger ones are scaled down. Animated GIFs up to ${MAX_ANIMATION_FRAMES} frames.`,
  ],
  [
    "Files out",
    `PNG and animated GIF at ×1 to ×${MAX_EXPORT_FACTOR}, SVG, a ZIP with a plate per ink, and plain text from the ASCII algorithms.`,
  ],
  [
    "For print",
    "A printed width in millimeters, centimeters or inches, which PNGs, plates and SVGs carry with them.",
  ],
  [
    "Privacy",
    <>
      Your images stay in this tab, on your device.{" "}
      <Link href="/privacy" className={textLink}>
        What the site counts
      </Link>
    </>,
  ],
];

/** The numbers row under the strip. */
const STATS: { value: string; label: string }[] = [
  {
    value: String(ALGORITHMS.length),
    label:
      "dithering algorithms, from Floyd–Steinberg to halftone screens and ASCII",
  },
  {
    value: String(PALETTE_PRESETS.length),
    label: "retro palettes, plus colors from your image or your own",
  },
  {
    value: "0",
    label: "bytes uploaded. Every pixel stays on your device",
  },
  {
    value: `×${MAX_EXPORT_FACTOR}`,
    label: "PNG export, every pixel a crisp block",
  },
  {
    value: String(MAX_ANIMATION_FRAMES),
    label: "GIF frames, all dithered with one shared palette",
  },
];

/** Hairlines between the stats: two columns on phones, one row from lg. */
const statCell = (index: number) =>
  cn(
    "border-line flex flex-col gap-3 py-8 sm:py-10",
    index % 2 === 0 ? "border-r pr-4" : "pl-4",
    index < STATS.length - 1 && "border-b",
    index === STATS.length - 1 && "col-span-2 border-r-0",
    "lg:col-span-1 lg:border-r lg:border-b-0 lg:px-6",
    index === 0 && "lg:pl-0",
    index === STATS.length - 1 && "lg:border-r-0 lg:pr-0",
  );

/** Space between the landing's sections, and the hairline above each. */
const band = "border-line px-page border-t py-20 lg:py-28";

const homeStructuredData = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    inLanguage: "en",
    publisher: {
      "@type": "Person",
      name: siteConfig.creator,
      url: siteConfig.links.github,
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    applicationCategory: "MultimediaApplication",
    browserRequirements: "Requires a modern web browser",
    operatingSystem: "Web",
    isAccessibleForFree: true,
    image: absoluteUrl(siteConfig.previewImage),
    screenshot: absoluteUrl(instrumentVariant("floyd-steinberg", "1-bit")),
    featureList: [
      `${ALGORITHMS.length} dithering algorithms`,
      `${PALETTE_PRESETS.length} color palettes`,
      "Pixel art preset",
      "CMYK and RGB separation",
      "Halftone screens and ASCII art",
      "A file per ink for screen printing and risograph",
      "SVG export with vector halftone dots",
      "Print size in millimeters, centimeters or inches",
      "Local processing, no uploads",
      `PNG and animated GIF export at ×1 to ×${MAX_EXPORT_FACTOR}`,
    ],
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
  faqStructuredData(HOME_FAQ),
];

export default function HomePage() {
  return (
    <div className="relative min-h-svh overflow-x-clip">
      <StructuredData data={homeStructuredData} />
      <ScrollReveal />

      <SiteHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-col focus:outline-hidden"
      >
        <section className="px-page grid gap-10 pt-14 pb-14 md:pt-20 lg:grid-cols-12 lg:items-end lg:gap-8 lg:pt-28 lg:pb-20">
          <h1
            tabIndex={-1}
            className="font-display text-hero focus:outline-hidden lg:col-span-8"
          >
            <span className="text-label mb-6 flex items-center gap-2.5 font-sans tracking-normal">
              <span aria-hidden="true" className="bg-fg size-1.5" />
              Online dithering & pixel art converter
            </span>
            <span className="block">Dither</span>
            <span className="block">
              {/* The word's box is 4.08 × 0.94 em: 131 × 30 cells. */}
              <DitheredWords columns={131} rows={30}>
                anything.
              </DitheredWords>
            </span>
          </h1>

          <div className="flex flex-col gap-7 lg:col-span-4 lg:pb-2">
            <p className="text-body text-fg-muted">
              Turn photos and animated GIFs into{" "}
              <span className="whitespace-nowrap">1-bit</span>, halftone or
              pixel art for album covers, game sprites, posters and laser
              engraving.{" "}
              <span className="text-fg">
                Every pixel is processed on your device.
              </span>
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button asChild size="lg">
                <Link href="/editor">Dither your image</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href={SAMPLE_LINK}>Try the sample</Link>
              </Button>
            </div>
            <p className="text-readout text-fg-subtle">
              No account · No watermark · No upload
            </p>
          </div>
        </section>

        <HeroStrip />

        <section aria-label="In numbers">
          <dl data-reveal className="px-page grid grid-cols-2 lg:grid-cols-5">
            {STATS.map((stat, index) => (
              <div key={stat.label} className={statCell(index)}>
                <dt className="text-fg-muted order-2 max-w-56 text-sm leading-snug">
                  {stat.label}
                </dt>
                <dd className="font-pixel text-title order-1 font-normal tracking-normal">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="editor-heading" className={band}>
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
            <div
              data-reveal
              className="flex flex-col items-start gap-5 lg:col-span-5"
            >
              <Chapter number={1}>Live</Chapter>
              <h2
                id="editor-heading"
                className="font-display text-title text-balance"
              >
                A real editor, not a filter.
              </h2>
              <p className="text-fg-muted max-w-md leading-relaxed">
                Undo anything, compare with the original, save looks of your own
                and share the exact settings as a link. Try it here: every
                algorithm with every palette, on{" "}
                <Link href={workHref(instrumentWork)} className={textLink}>
                  {instrumentWork.title}
                </Link>{" "}
                from the gallery. Move a slider and the editor’s own engine
                dithers it again, on this page.
              </p>
              <Link href="/editor" className={`${textLink} text-sm`}>
                Open the editor →
              </Link>
            </div>
            <div
              data-reveal
              className="flex justify-center lg:col-span-7 lg:justify-end"
            >
              <HeroInstrument
                algorithms={INSTRUMENT_ALGORITHMS}
                palettes={INSTRUMENT_PALETTES}
                variantPattern={INSTRUMENT_VARIANT_PATTERN}
                size={VARIANT_SIZE}
                original={{
                  src: INSTRUMENT_ORIGINAL.src,
                  alt: `${instrumentWork.title}, ${getWorkGuide(instrumentWork.slug)?.by}, before dithering`,
                }}
                subject="The same picture"
                editorHref={`/editor?work=${instrumentWork.slug}`}
              />
            </div>
          </div>
        </section>

        <section aria-labelledby="diffusion-heading" className={band}>
          <DiffusionDemo>
            <div data-reveal className="flex flex-col gap-4">
              <Chapter number={2}>How it works</Chapter>
              <h2 id="diffusion-heading" className="font-display text-title">
                One pixel at a time.
              </h2>
              <p className="text-body text-fg-muted">
                Each pixel of the sphere is rounded to black or white, and what
                was lost is pushed onto the neighbors still waiting.
                Floyd–Steinberg splits it four ways, so the average tone
                survives: a 25% gray comes out as one lit pixel in four.
              </p>
            </div>
          </DiffusionDemo>
        </section>

        <section aria-labelledby="algorithms-heading" className={band}>
          <SectionHead
            id="algorithms-heading"
            number={3}
            eyebrow="Algorithms"
            title={`${ALGORITHMS.length} algorithms, ${FAMILY_COUNT} families.`}
            link={{
              label: `Compare all ${ALGORITHMS.length}`,
              href: "/algorithms",
            }}
          >
            A work from the{" "}
            <Link href="/gallery" className={textLink}>
              gallery
            </Link>{" "}
            through each family’s best-known algorithm. Every algorithm has its
            own page with a before and after.
          </SectionHead>
          {/* Each card's picture, name, description and list sit in rows
              shared with its neighbors, so the lists start level. A card
              takes the rows' gap as it is (a gap of its own would leave its
              short rows too tall), so what parts one line of cards from the
              next is the margin under each card's list, taken back after
              the last line. */}
          <ul className="-mb-8 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {ALGORITHM_CATEGORIES.map((category) => (
              <FamilyCard key={category.id} category={category.id} />
            ))}
          </ul>
        </section>

        <section aria-labelledby="color-heading" className={band}>
          <SectionHead
            id="color-heading"
            number={4}
            eyebrow="Color"
            title="Color, four ways."
          >
            Every algorithm works in each of the editor’s four color modes. Here
            is one of them, {algorithmName(VARIANT_ALGORITHMS[0])}, on the same
            picture in all four.
          </SectionHead>
          <ColorModes />

          {/* What the palette mode holds. */}
          <section
            aria-labelledby="palettes-heading"
            className="border-line mt-16 border-t pt-12 lg:mt-20 lg:pt-16"
          >
            <div
              data-reveal
              className="mb-10 grid gap-x-8 gap-y-5 lg:mb-12 lg:grid-cols-12 lg:items-end"
            >
              <h3
                id="palettes-heading"
                className="font-display text-heading text-balance lg:col-span-7"
              >
                Game Boy, NES, <span className="whitespace-nowrap">PICO-8</span>
                , CGA. And yours.
              </h3>
              <div className="flex flex-col items-start gap-4 lg:col-span-4 lg:col-start-9">
                <p className="text-fg-muted leading-relaxed">
                  Dither straight to the colors of a console, a print process or
                  your own image. Each palette matches by color or by
                  brightness.
                </p>
                <Link href="/palettes" className={`${textLink} text-sm`}>
                  All {PALETTE_PRESETS.length} palettes →
                </Link>
              </div>
            </div>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
              {FEATURED_PALETTES.map(({ palette: id, work: slug }) => {
                const palette = getPalettePreset(id);
                return (
                  palette && (
                    <PaletteCard
                      key={id}
                      name={palette.name}
                      href={paletteHref(id)}
                      work={work(slug)}
                      colors={palette.colors}
                      detail={`by ${palette.match}`}
                    />
                  )
                );
              })}
              <PaletteCard
                name="Your colors"
                href="/palettes#group-dynamic"
                work={work(EXTRACTED_WORK)}
                colors={workPalettes[EXTRACTED_WORK]}
                count={`${MIN_PALETTE_COLORS}–${MAX_PALETTE_COLORS}`}
                detail="from your image"
              />
            </ul>
          </section>
        </section>

        <section aria-labelledby="print-heading" className={band}>
          <SectionHead
            id="print-heading"
            number={5}
            eyebrow="Print"
            title="From the screen to the press."
            link={{
              label: `Open ${posterWork.title} in the editor`,
              href: `/editor?work=${posterWork.slug}`,
            }}
          >
            A press lays down ink or leaves the paper bare, which is what a
            dither draws. The editor writes the files a print shop asks for: a
            plate per ink, vectors and real sizes.
          </SectionHead>
          <PrintChapter />
        </section>

        <section aria-label="Pixel art and animated GIFs" className={band}>
          <Chapter number={6} className="mb-10 lg:mb-12">
            Pixel art and GIFs
          </Chapter>
          {/* Side by side, the two articles share rows: the figures, the
              headings and the copy line up. */}
          <div className="grid gap-16 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-5">
            <article
              aria-labelledby="pixel-art-heading"
              className="flex flex-col gap-5 lg:row-span-4 lg:grid lg:grid-rows-subgrid"
            >
              <figure
                data-reveal
                className="bg-well mb-3 flex flex-col gap-3 rounded-xl p-3"
              >
                {/* The largest whole scale that fits, up to 4×; as tall as
                    the GIFs beside it. */}
                <div
                  className="@container-size flex aspect-5/4 items-center justify-center lg:aspect-auto lg:flex-1"
                  style={crispVars(workResult(pixelArtWork), 4)}
                >
                  {/* Holds the coarse-to-native "enhance" canvas while it
                      plays. */}
                  <div className="relative">
                    <Image
                      data-enhance
                      src={workResult(pixelArtWork).src}
                      alt={workAlt(pixelArtWork)}
                      width={workResult(pixelArtWork).width}
                      height={workResult(pixelArtWork).height}
                      unoptimized
                      className="crisp-fit pixelated"
                    />
                  </div>
                </div>
                <figcaption className="text-readout text-fg-muted px-1 pb-1">
                  <Link href={workHref(pixelArtWork)} className={textLink}>
                    {pixelArtWork.title}
                  </Link>{" "}
                  · {pixelArtWork.short}
                </figcaption>
              </figure>
              <h2 id="pixel-art-heading" className="font-display text-heading">
                Photo to pixel art in one click.
              </h2>
              <p className="text-fg-muted max-w-xl leading-relaxed">
                The pixel art preset shrinks any image to about 128 × 96 pixels’
                worth of detail, whatever its shape, snaps it to PICO-8 with a
                2×2 Bayer pattern and exports crisp at ×4 or ×8. For sprites and
                game assets, save at ×1: dithered images export as indexed PNGs.
              </p>
              <Button
                asChild
                variant="outline"
                className="self-start lg:justify-self-start"
              >
                <Link href={PIXEL_ART_LINK}>Try the pixel art preset</Link>
              </Button>
            </article>

            <article
              aria-labelledby="gif-heading"
              className="flex flex-col gap-5 lg:row-span-4 lg:grid lg:grid-rows-subgrid"
            >
              <div data-reveal className="mb-3 min-w-0">
                <AnimatedGifDemo
                  gifs={gifWorks.map((gif) => {
                    const { src, still, width, height } = workResult(gif);
                    return { src, still, width, height, alt: workAlt(gif) };
                  })}
                  caption={gifWorks.map((gif, index) => (
                    <Fragment key={gif.slug}>
                      {index > 0 && " · "}
                      <Link href={workHref(gif)} className={textLink}>
                        {gif.title}
                      </Link>
                    </Fragment>
                  ))}
                />
              </div>
              <h2 id="gif-heading" className="font-display text-heading">
                Animated GIFs, frame by frame.
              </h2>
              <p className="text-fg-muted max-w-xl leading-relaxed">
                Every frame is dithered with one shared palette, so colors hold
                still. Up to {MAX_ANIMATION_FRAMES} frames, saved as a GIF that
                loops like the original. Ordered patterns like{" "}
                <Link href="/algorithms/bayer-8-8" className={textLink}>
                  Bayer
                </Link>{" "}
                and{" "}
                <Link href="/algorithms/blue-noise" className={textLink}>
                  Blue Noise
                </Link>{" "}
                stay put between frames, so the animation doesn’t shimmer.
              </p>
              <Link
                href={`/editor?work=${gifWorks[0].slug}`}
                className={`${textLink} self-start text-sm lg:justify-self-start`}
              >
                Open {gifWorks[0].title} in the editor →
              </Link>
            </article>
          </div>
        </section>

        <section aria-labelledby="faq-heading" className={cn(band, "mb-8")}>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
            <div data-reveal className="flex flex-col gap-4 lg:col-span-4">
              <Chapter number={7}>Details</Chapter>
              <h2 id="faq-heading" className="font-display text-title">
                Questions, answered.
              </h2>
              <p className="text-hint text-fg-muted">
                Something missing?{" "}
                <a
                  href={FEATURE_IDEA_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={textLink}
                >
                  Suggest a feature
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>{" "}
                or{" "}
                <a
                  href={BUG_REPORT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={textLink}
                >
                  report a bug
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>{" "}
                on GitHub.
              </p>
            </div>
            <div
              data-reveal
              className="flex flex-col gap-12 lg:col-span-7 lg:col-start-6"
            >
              <dl className="border-line border-t">
                {FACTS.map(([term, value]) => (
                  <div
                    key={term}
                    className="border-line grid gap-x-6 gap-y-1 border-b py-3.5 sm:grid-cols-4 sm:items-baseline"
                  >
                    <dt className="text-label text-fg">{term}</dt>
                    <dd className="text-fg-muted text-sm leading-relaxed sm:col-span-3">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <FaqList faq={HOME_FAQ} className="max-w-none" />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

/**
 * The line above a chapter's title: its number on the page, then what it is
 * about.
 */
function Chapter({
  number,
  className,
  children,
}: {
  number: number;
  className?: string;
  children: string;
}) {
  return (
    <p className={cn("text-eyebrow text-fg-muted", className)}>
      <span className="text-fg">{String(number).padStart(2, "0")}</span> ·{" "}
      {children}
    </p>
  );
}

function SectionHead({
  id,
  number,
  eyebrow,
  title,
  link,
  children,
}: {
  id: string;
  number: number;
  eyebrow: string;
  title: React.ReactNode;
  link?: { label: string; href: string };
  children: React.ReactNode;
}) {
  return (
    <div
      data-reveal
      className="mb-12 grid gap-x-8 gap-y-5 lg:mb-16 lg:grid-cols-12 lg:items-end"
    >
      <div className="flex flex-col gap-4 lg:col-span-7">
        <Chapter number={number}>{eyebrow}</Chapter>
        <h2 id={id} className="font-display text-title text-balance">
          {title}
        </h2>
      </div>
      <div className="flex flex-col items-start gap-4 lg:col-span-4 lg:col-start-9">
        <p className="text-fg-muted leading-relaxed">{children}</p>
        {link && (
          <Link href={link.href} className={`${textLink} text-sm`}>
            {link.label} →
          </Link>
        )}
      </div>
    </div>
  );
}

/**
 * Inline variables of the crisp-fit utility for a picture of `size`, up to
 * `max` times its size.
 */
function crispVars(size: { width: number; height: number }, max: number) {
  return {
    "--crisp-width": `${size.width}px`,
    "--crisp-ratio": size.width / size.height,
    "--crisp-max": `${size.width * max}px`,
  } as CSSProperties;
}

function FamilyCard({ category }: { category: AlgorithmCategory }) {
  const family = getCategory(category);
  const lead = getAlgorithm(FAMILY_LEADS[category].algorithm);
  const slug = FAMILY_LEADS[category].work;
  const shown = slug ? work(slug) : null;
  if (!family || !lead) return null;
  // Numbered as the catalog counts them, like the instrument's counter.
  const members = ALGORITHMS.flatMap((algorithm, index) =>
    algorithm.category === category ? [{ algorithm, number: index + 1 }] : [],
  );
  const listed = members.slice(0, FAMILY_LISTED);
  const more = members.length - listed.length;
  const familyHref = `/algorithms#family-${category}`;

  return (
    <li
      data-reveal
      data-reveal-group="families"
      className="group relative row-span-4 grid grid-rows-subgrid"
    >
      {/* Square in four columns; in two, no taller than a card and its
          mat. */}
      {shown ? (
        <WorkPicture
          work={shown}
          alt={workAlt(shown)}
          className="bg-well aspect-square max-h-78"
        />
      ) : (
        // No work of the gallery in this family yet: the instrument's,
        // through its lead algorithm, at a whole scale that covers the box.
        <div className="bg-well @container relative aspect-square max-h-78 overflow-hidden">
          <Image
            src={instrumentVariant(lead.slug, VARIANT_PALETTES[0])}
            alt={`${instrumentWork.title}, ${getWorkGuide(instrumentWork.slug)?.by}, dithered with ${lead.name} in 1-bit`}
            width={VARIANT_SIZE.width}
            height={VARIANT_SIZE.height}
            unoptimized
            className="crisp-cover"
            style={
              {
                "--crisp-width": `${VARIANT_SIZE.width}px`,
                "--crisp-max": `${VARIANT_SIZE.width * 2}px`,
              } as CSSProperties
            }
          />
        </div>
      )}
      <h3 className="font-display text-heading flex items-baseline justify-between gap-3">
        {/* Stretched over the picture and the description. */}
        <Link
          href={familyHref}
          className={`group-hover:text-fg-strong after:absolute after:inset-0 ${focusRing}`}
        >
          {family.name}
        </Link>
        <span className="font-pixel text-fg-muted font-normal tracking-normal">
          <span className="sr-only">: </span>
          {members.length}
          <span className="sr-only">
            {members.length === 1 ? " algorithm" : " algorithms"}
          </span>
        </span>
      </h3>
      <p className="text-fg-muted text-sm leading-relaxed">
        {family.description}
      </p>
      {/* Above the card's link: each row opens its own page. */}
      <div className="relative z-10 mb-8 flex flex-col items-start gap-3">
        <ol className="border-line flex w-full flex-col border-b">
          {listed.map(({ algorithm, number }) => (
            <li
              key={algorithm.slug}
              className="border-line flex items-baseline gap-3 border-t py-2"
            >
              <span className="text-readout text-fg-subtle">
                {String(number).padStart(2, "0")}
              </span>
              <Link
                href={`/algorithms/${algorithm.slug}`}
                className={`hover:text-fg-strong min-w-0 truncate text-sm font-medium ${focusRing}`}
              >
                {algorithm.shortName}
              </Link>
              {algorithm.slug === lead.slug && (
                <span className="text-readout text-fg-subtle ml-auto">
                  pictured
                </span>
              )}
            </li>
          ))}
        </ol>
        {more > 0 && (
          <Link href={familyHref} className={`${textLink} text-sm`}>
            +{more} more
            <span className="sr-only">
              {" "}
              {family.name.toLowerCase()}{" "}
              {more === 1 ? "algorithm" : "algorithms"}
            </span>
          </Link>
        )}
      </div>
    </li>
  );
}

function PaletteCard({
  name,
  href,
  work: shown,
  colors,
  count = String(colors.length),
  detail,
}: {
  name: string;
  href: string;
  /** A work in the palette. */
  work: Work;
  colors: readonly string[];
  count?: string;
  detail: string;
}) {
  return (
    <li
      data-reveal
      data-reveal-group="palettes"
      className="group relative flex min-w-0 flex-col gap-3"
    >
      <div className="bg-well">
        <WorkPicture
          work={shown}
          alt={workAlt(shown)}
          className="aspect-square"
        />
        <SwatchStrip colors={colors} />
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h4 className="text-label min-w-0 truncate">
          {/* Stretched over the whole card. */}
          <Link
            href={href}
            className={`group-hover:text-fg-strong after:absolute after:inset-0 ${focusRing}`}
          >
            {name}
          </Link>
        </h4>
        <span className="text-readout text-fg-muted">
          {count} · {detail}
        </span>
      </div>
    </li>
  );
}
