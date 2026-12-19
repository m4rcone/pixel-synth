import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { FaqList } from "@/components/faq-list";
import { AnimatedGifDemo } from "@/components/landing/animated-gif-demo";
import { DiffusionDemo } from "@/components/landing/diffusion-demo";
import { DitheredWords } from "@/components/landing/dithered-words";
import { HeroStrip } from "@/components/landing/hero-strip";
import { ScrollReveal } from "@/components/landing/scroll-reveal";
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
import {
  ALGORITHM_CATEGORIES,
  type AlgorithmCategory,
  type AlgorithmId,
  ALGORITHMS,
  getAlgorithm,
  getCategory,
  PREVIEW_SIZE,
  previewAlt,
} from "@/lib/algorithms";
import { MAX_ANIMATION_FRAMES } from "@/lib/editor/animation-limits";
import { EXPORT_FACTORS } from "@/lib/editor/export";
import { PIXEL_ART_LINK } from "@/lib/editor/pixel-art";
import extractedColors from "@/data/sample-extracted-palette.json";
import { faqStructuredData } from "@/lib/faq";
import { BUG_REPORT_URL, FEATURE_IDEA_URL } from "@/lib/feedback";
import { HOME_FAQ } from "@/lib/home-faq";
import { paletteHref } from "@/lib/palette-guides";
import {
  getPalettePreset,
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  PALETTE_PRESETS,
} from "@/lib/palettes";
import {
  ANIMATED_DITHER,
  ANIMATED_SAMPLE,
  HERO_ALGORITHMS,
  HERO_ORIGINAL,
  HERO_PALETTES,
  HERO_VARIANT_PATTERN,
  HERO_SIZE,
  heroVariant,
  PALETTE_PREVIEW_SIZE,
  palettePreview,
  PIXEL_ART_PREVIEW,
} from "@/lib/samples";
import { absoluteUrl, siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

const SAMPLE_LINK = "/editor?sample=1";
const ANIMATED_SAMPLE_LINK = "/editor?sample=animated";

const paletteName = (id: string) => getPalettePreset(id)?.name ?? id;
const algorithmName = (slug: string) => getAlgorithm(slug)?.shortName ?? slug;

const HERO_ALGORITHM_LIST: HeroAlgorithmInfo[] = HERO_ALGORITHMS.map((id) => ({
  id,
  name: algorithmName(id),
}));

const HERO_PALETTE_LIST = HERO_PALETTES.map((id): HeroPaletteInfo => {
  const preset = getPalettePreset(id);
  return preset
    ? { id, name: preset.name, colors: preset.colors.length, param: id }
    : { id, name: "1-bit", colors: 2, param: null };
});

const MAX_EXPORT_FACTOR = EXPORT_FACTORS.at(-1);

/** The numbers row under the strip; plain numbers count up as it scrolls in. */
const STATS: { value: string; count?: boolean; label: string }[] = [
  {
    value: String(ALGORITHMS.length),
    count: true,
    label: "dithering algorithms, from Floyd–Steinberg to halftone screens",
  },
  {
    value: String(PALETTE_PRESETS.length),
    count: true,
    label: "retro palettes, plus colors from your image or your own",
  },
  {
    value: "0",
    count: true,
    label: "bytes uploaded. Every pixel stays on your device",
  },
  {
    value: `×${MAX_EXPORT_FACTOR}`,
    label: "PNG export, every pixel a crisp block",
  },
  {
    value: String(MAX_ANIMATION_FRAMES),
    count: true,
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
    screenshot: absoluteUrl(heroVariant("floyd-steinberg", "1-bit")),
    featureList: [
      `${ALGORITHMS.length} dithering algorithms`,
      `${PALETTE_PRESETS.length} color palettes`,
      "Pixel art preset",
      "CMYK separation",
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
            <span className="block">Smooth in.</span>
            <span className="block whitespace-nowrap">
              {/* The phrase's box is 4.61 × 0.94 em: 148 × 30 cells. */}
              <DitheredWords columns={148} rows={30}>
                Dither out.
              </DitheredWords>
              <span aria-hidden="true" className="hero-caret animate-caret" />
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
                  {stat.count ? (
                    <>
                      {/* The visible copy counts up as it scrolls in. */}
                      <span aria-hidden="true" data-count={stat.value}>
                        {stat.value}
                      </span>
                      <span className="sr-only">{stat.value}</span>
                    </>
                  ) : (
                    stat.value
                  )}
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
              <p className="text-eyebrow text-fg-subtle">The editor</p>
              <h2
                id="editor-heading"
                className="font-display text-title text-balance"
              >
                A real editor, not a filter.
              </h2>
              <p className="text-fg-muted max-w-md leading-relaxed">
                Undo anything, compare with the original, save looks of your own
                and share the exact settings as a link. Try it here: every
                algorithm with every palette, on the sample.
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
                algorithms={HERO_ALGORITHM_LIST}
                palettes={HERO_PALETTE_LIST}
                variantPattern={HERO_VARIANT_PATTERN}
                size={HERO_SIZE}
                original={HERO_ORIGINAL}
              />
            </div>
          </div>
        </section>

        <section aria-labelledby="diffusion-heading" className={band}>
          <DiffusionDemo>
            <div data-reveal className="flex flex-col gap-4">
              <p className="text-eyebrow text-fg-subtle">How dithering works</p>
              <h2 id="diffusion-heading" className="font-display text-title">
                One pixel at a time.
              </h2>
              <p className="text-body text-fg-muted">
                Each pixel is rounded to black or white, and what was lost is
                pushed onto the neighbors still waiting. Floyd–Steinberg splits
                it four ways, so the average tone survives: a 25% gray comes out
                as one lit pixel in four.
              </p>
            </div>
          </DiffusionDemo>
        </section>

        <section aria-labelledby="algorithms-heading" className={band}>
          <SectionHead
            id="algorithms-heading"
            eyebrow="Algorithms"
            title={`${ALGORITHMS.length} algorithms, four families.`}
            link={{
              label: `Compare all ${ALGORITHMS.length}`,
              href: "/algorithms",
            }}
          >
            The same terminal through one algorithm from each family. Every
            algorithm has its own page with a before and after.
          </SectionHead>
          <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-4">
            {ALGORITHM_CATEGORIES.map((category) => (
              <FamilyCard key={category.id} category={category.id} />
            ))}
          </ul>
        </section>

        <section aria-labelledby="palettes-heading" className={band}>
          <SectionHead
            id="palettes-heading"
            eyebrow="Palettes"
            title={
              <>
                Game Boy, NES, <span className="whitespace-nowrap">PICO-8</span>
                , CGA. And yours.
              </>
            }
            link={{
              label: `All ${PALETTE_PRESETS.length} palettes`,
              href: "/palettes",
            }}
          >
            Dither straight to the colors of a console, a print process or your
            own image. Each palette matches by color or by brightness.
          </SectionHead>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
            {FEATURED_PALETTES.map((id) => {
              const palette = getPalettePreset(id);
              return (
                palette && (
                  <PaletteCard
                    key={id}
                    name={palette.name}
                    href={paletteHref(id)}
                    image={palettePreview(id)}
                    colors={palette.colors}
                    detail={`by ${palette.match}`}
                  />
                )
              );
            })}
            <PaletteCard
              name="Your colors"
              href="/palettes#group-dynamic"
              image={palettePreview("extracted")}
              colors={extractedColors}
              count={`${MIN_PALETTE_COLORS}–${MAX_PALETTE_COLORS}`}
              detail="from your image"
            />
          </ul>
        </section>

        <section aria-label="Pixel art and animated GIFs" className={band}>
          <div className="grid gap-16 lg:grid-cols-2 lg:gap-8">
            <article
              aria-labelledby="pixel-art-heading"
              className="flex flex-col gap-5"
            >
              <figure
                data-reveal
                className="bg-well mb-3 flex flex-col gap-4 rounded-xl p-5 sm:p-8"
              >
                {/* Holds the coarse-to-native "enhance" canvas while it plays. */}
                <div className="relative">
                  <Image
                    data-enhance
                    src={PIXEL_ART_PREVIEW.src}
                    alt={`The sample image at ${PIXEL_ART_PREVIEW.width} by ${PIXEL_ART_PREVIEW.height} pixels, PICO-8 palette, 2×2 Bayer pattern`}
                    width={PIXEL_ART_PREVIEW.width}
                    height={PIXEL_ART_PREVIEW.height}
                    unoptimized
                    className="pixelated w-full"
                  />
                </div>
                <figcaption className="text-readout text-fg-muted">
                  {PIXEL_ART_PREVIEW.width} × {PIXEL_ART_PREVIEW.height} px ·
                  PICO-8 · Bayer 2×2 · shown enlarged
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
              <Button asChild variant="outline" className="self-start">
                <Link href={PIXEL_ART_LINK}>Try the pixel art preset</Link>
              </Button>
            </article>

            <article
              aria-labelledby="gif-heading"
              className="flex flex-col gap-5"
            >
              <div data-reveal className="mb-3 min-w-0">
                <AnimatedGifDemo
                  src={ANIMATED_DITHER.src}
                  still={ANIMATED_DITHER.still}
                  width={ANIMATED_DITHER.width}
                  height={ANIMATED_DITHER.height}
                  alt={`The animated sample, a neon grid rolling toward a striped sun, dithered with ${algorithmName(ANIMATED_DITHER.algorithm)} and the ${paletteName(ANIMATED_DITHER.palette)} palette`}
                  caption={`${ANIMATED_SAMPLE.frames} frames · ${ANIMATED_SAMPLE.delay} ms · ${algorithmName(ANIMATED_DITHER.algorithm)} · ${paletteName(ANIMATED_DITHER.palette)}`}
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
                href={ANIMATED_SAMPLE_LINK}
                className={`${textLink} self-start text-sm`}
              >
                Open the animated sample →
              </Link>
            </article>
          </div>
        </section>

        <section aria-labelledby="faq-heading" className={cn(band, "mb-8")}>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
            <div data-reveal className="flex flex-col gap-4 lg:col-span-4">
              <p className="text-eyebrow text-fg-subtle">FAQ</p>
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
            <div data-reveal className="lg:col-span-7 lg:col-start-6">
              <FaqList faq={HOME_FAQ} className="max-w-none" />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function SectionHead({
  id,
  eyebrow,
  title,
  link,
  children,
}: {
  id: string;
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
        <p className="text-eyebrow text-fg-subtle">{eyebrow}</p>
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

/** The algorithm that stands for each family on the landing. */
const FAMILY_LEADS: Record<AlgorithmCategory, AlgorithmId> = {
  "error-diffusion": "floyd-steinberg",
  ordered: "bayer-8-8",
  noise: "void-and-cluster",
  screen: "halftone",
};

function FamilyCard({ category }: { category: AlgorithmCategory }) {
  const family = getCategory(category);
  const members = ALGORITHMS.filter(
    (algorithm) => algorithm.category === category,
  );
  const lead = getAlgorithm(FAMILY_LEADS[category]);
  if (!family || !lead) return null;
  const others = members.filter((algorithm) => algorithm.slug !== lead.slug);

  return (
    <li
      data-reveal
      data-reveal-group="families"
      className="group relative flex flex-col gap-4"
    >
      {/* Narrower than the 400 px preview, so scaled down smoothly
          (nearest-neighbor would add moiré). */}
      <Image
        src={lead.preview}
        alt={previewAlt(lead)}
        width={PREVIEW_SIZE}
        height={PREVIEW_SIZE}
        unoptimized
        className="bg-well w-full"
      />
      <div className="flex flex-col gap-1">
        <p className="text-hint text-fg-muted flex justify-between gap-2">
          {family.name}
          <span aria-hidden="true" className="text-readout">
            {members.length}
          </span>
        </p>
        <h3 className="font-display text-heading">
          {/* Stretched over the whole card. */}
          <Link
            href={`/algorithms/${lead.slug}`}
            className={`group-hover:text-fg-strong after:absolute after:inset-0 ${focusRing}`}
          >
            {lead.shortName}
          </Link>
        </h3>
        <p className="text-readout text-fg-subtle">
          {[lead.author, lead.year].filter(Boolean).join(" · ")}
        </p>
      </div>
      <p className="text-fg-muted text-sm leading-relaxed">
        {family.description}
      </p>
      <Link
        href={`/algorithms#family-${category}`}
        className={`${textLink} relative z-10 self-start text-sm`}
      >
        +{others.length} more
        <span className="sr-only">
          {" "}
          {family.name.toLowerCase()}{" "}
          {others.length === 1 ? "algorithm" : "algorithms"}
        </span>
      </Link>
    </li>
  );
}

/** The best-known palettes; the title names the first four. */
const FEATURED_PALETTES = [
  "gameboy",
  "nes",
  "pico8",
  "cga-cyan-magenta",
  "c64",
  "riso",
  "cyanotype",
];

function PaletteCard({
  name,
  href,
  image,
  colors,
  count = String(colors.length),
  detail,
}: {
  name: string;
  href: string;
  image: string;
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
        {/* Narrower than the preview: scaled down smoothly. */}
        <Image
          src={image}
          alt=""
          width={PALETTE_PREVIEW_SIZE.width}
          height={PALETTE_PREVIEW_SIZE.height}
          unoptimized
          className="w-full"
        />
        {/* Loads one color at a time as it scrolls in: 360 ms per strip. */}
        <div
          aria-hidden="true"
          data-strip
          className="flex h-2"
          style={
            { "--swatch-step": `${360 / colors.length}ms` } as CSSProperties
          }
        >
          {colors.map((color, index) => (
            <span
              key={index}
              className="flex-1"
              style={{ backgroundColor: color, "--i": index } as CSSProperties}
            />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h3 className="text-label min-w-0 truncate">
          {/* Stretched over the whole card. */}
          <Link
            href={href}
            className={`group-hover:text-fg-strong after:absolute after:inset-0 ${focusRing}`}
          >
            {name}
          </Link>
        </h3>
        <span className="text-readout text-fg-muted">
          {count} · {detail}
        </span>
      </div>
    </li>
  );
}
