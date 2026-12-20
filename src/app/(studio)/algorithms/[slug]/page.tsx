import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { ArrowUpToLine } from "lucide-react";
import {
  AlgorithmPseudocode,
  MethodDiagram,
  methodFacts,
} from "@/components/algorithm-method";
import { CompareSlider } from "@/components/compare-slider";
import { FaqList, RichText } from "@/components/faq-list";
import { focusRing, textLink } from "@/components/ui/link-styles";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { PagerLink } from "@/components/pager-link";
import { SiteFooter } from "@/components/site-footer";
import { StructuredData } from "@/components/structured-data";
import { Button } from "@/components/ui/button";
import {
  ALGORITHMS,
  ditheringName,
  getAlgorithm,
  getCategory,
  PREVIEW_FOCUS,
  PREVIEW_SIZE,
  PREVIEW_SOURCE,
  previewAlt,
  previewIn,
  previewLook,
  previewPalette,
  type Algorithm,
  type AlgorithmId,
} from "@/lib/algorithms";
import { FAMILY_HEADLINES, getGuide, guideTitle } from "@/lib/algorithm-guides";
import { diffusesError, getMethod } from "@/lib/editor/dither";
import { faqStructuredData, type FaqPart } from "@/lib/faq";
import { paletteHref } from "@/lib/palette-guides";
import { PALETTE_PRESETS, paletteStripes } from "@/lib/palettes";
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
  return ALGORITHMS.map(({ slug }) => ({ slug }));
}

/** "Atkinson Dithering", "Random Dithering". */
const heading = (algorithm: Algorithm) =>
  `${ditheringName(algorithm)} Dithering`;

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const algorithm = getAlgorithm((await params).slug);
  if (!algorithm) return {};
  return pageMetadata({
    title: guideTitle(algorithm),
    description: getGuide(algorithm).description,
    path: `/algorithms/${algorithm.slug}`,
  });
}

export default async function AlgorithmPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const algorithm = getAlgorithm((await params).slug);
  if (!algorithm) notFound();

  const index = ALGORITHMS.findIndex((a) => a.slug === algorithm.slug);
  // The last one wraps around to the first.
  const next = ALGORITHMS[(index + 1) % ALGORITHMS.length];
  const category = getCategory(algorithm.category);
  const headlines = FAMILY_HEADLINES[algorithm.category];
  const path = `/algorithms/${algorithm.slug}`;
  const guide = getGuide(algorithm);
  const palette = previewPalette(algorithm);
  // Knoll and Yliluoma only differ from Bayer with a palette: bring it along.
  const editorLink = (sample: boolean) =>
    `/editor?${new URLSearchParams({
      ...(sample && { sample: "1" }),
      algorithm: algorithm.slug,
      ...(palette && { palette: palette.id }),
    })}`;
  const facts = [
    {
      label: /&|,|\band\b|^Various/.test(algorithm.author ?? "")
        ? "Authors"
        : "Author",
      value: algorithm.author ?? "Unknown",
    },
    { label: "Published", value: algorithm.year ?? "Unknown" },
    { label: "Family", value: category.name },
    ...methodFacts(algorithm.slug),
    { label: "Complexity", value: capitalize(algorithm.complexity) },
    { label: "In animation", value: animationLook(algorithm.slug) },
  ];
  // The palettes "Works with" links to, in order, as chips. Presets that
  // share a page (Game Boy and Game Boy Pocket) are told apart by name.
  const pairs = guide.use.worksWith.flatMap((part) => {
    if (typeof part === "string") return [];
    const linked = PALETTE_PRESETS.filter(
      (preset) => paletteHref(preset.id) === part.href,
    );
    const preset =
      linked.find((candidate) => candidate.name === part.text) ?? linked[0];
    return preset ? [preset] : [];
  });

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: heading(algorithm),
      description: guide.description,
      url: absoluteUrl(path),
      image: absoluteUrl(algorithm.preview),
      inLanguage: "en",
      about: {
        "@type": "Thing",
        name: algorithm.name,
        ...(algorithm.author ? { creator: algorithm.author } : {}),
      },
      isPartOf: {
        "@type": "CollectionPage",
        name: "Dithering algorithms",
        url: absoluteUrl("/algorithms"),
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
      { name: "Algorithms", path: "/algorithms" },
      { name: algorithm.name, path },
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
        <article className="flex flex-col">
          <header className="px-page flex flex-col gap-10 pt-6 pb-12 md:pt-8 xl:pb-14">
            <PageBreadcrumb
              trail={[
                { label: "Algorithms", href: "/algorithms" },
                {
                  label: category.name,
                  href: `/algorithms#family-${category.id}`,
                },
              ]}
              page={algorithm.shortName}
            />
            <div className="flex flex-col gap-8 xl:flex-row xl:items-end xl:justify-between xl:gap-10">
              <div className="flex min-w-0 flex-col gap-6">
                <p className="text-eyebrow text-fg-muted">
                  {[category.name, algorithm.year].filter(Boolean).join(" · ")}
                </p>
                <h1
                  tabIndex={-1}
                  className="font-display text-display focus:outline-hidden"
                >
                  {algorithm.shortName}
                </h1>
              </div>
              <div className="flex flex-col gap-6 xl:w-100 xl:shrink-0">
                <p className="text-body text-fg-muted max-w-2xl">
                  {guide.intro}
                </p>
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <Button asChild size="lg">
                    <Link href={editorLink(false)}>
                      <ArrowUpToLine aria-hidden="true" />
                      Try it on your image
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link href={editorLink(true)}>Try the sample</Link>
                  </Button>
                </div>
              </div>
            </div>
          </header>

          <div className="px-page flex flex-col gap-12 pb-20 lg:pb-28 xl:flex-row xl:items-start xl:gap-16">
            {/* 400 px specimen at 2× where it fits, else cropped at 1× or 2×:
              every dot stays square. */}
            <div className="w-full max-w-200 min-w-0 xl:flex-1">
              <CompareSlider
                crisp
                grip="round"
                labels={{
                  before: "Original",
                  after: (
                    <>
                      <span className="max-sm:hidden">
                        {algorithm.shortName} ·{" "}
                      </span>
                      {previewLook(algorithm)}
                    </>
                  ),
                }}
                after={{ src: algorithm.preview, alt: previewAlt(algorithm) }}
                before={{
                  src: PREVIEW_SOURCE,
                  alt: "The same terminal before dithering",
                }}
                width={PREVIEW_SIZE}
                height={PREVIEW_SIZE}
                beforeSizes="(max-width: 1024px) 100vw, 800px"
              />
            </div>

            <div className="grid gap-x-10 gap-y-10 md:grid-cols-2 xl:flex xl:w-100 xl:shrink-0 xl:flex-col">
              <dl className="border-fg border-t md:col-span-2 md:grid md:grid-cols-2 md:gap-x-10 xl:block">
                {facts.map(({ label, value }) => (
                  <div
                    key={label}
                    className="border-line flex items-baseline justify-between gap-4 border-b py-3.5"
                  >
                    <dt className="text-readout text-fg-muted whitespace-nowrap">
                      {label}
                    </dt>
                    <dd className="text-label text-right">{value}</dd>
                  </div>
                ))}
              </dl>
              <MethodDiagram algorithm={algorithm.slug} />
              {pairs.length > 0 && (
                <div className="flex flex-col gap-3.5">
                  <p className="text-label">Works well with</p>
                  <ul className="flex flex-wrap gap-2">
                    {pairs.map((preset) => (
                      <li key={preset.id}>
                        <Link
                          href={paletteHref(preset.id)}
                          className={cn(
                            "border-line hover:border-fg text-label flex h-8 items-center gap-2 rounded-full border pr-3.5 pl-1.5 transition-colors",
                            focusRing,
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className="h-3 w-7 shrink-0"
                            style={{
                              backgroundImage: paletteStripes(preset.colors),
                            }}
                          />
                          {preset.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <section
            aria-labelledby="method-heading"
            className="border-line px-page flex flex-col gap-24 border-t py-20 lg:gap-28 lg:py-28"
          >
            <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
              <div className="flex flex-col gap-7 lg:col-span-5">
                <div className="flex flex-col gap-5">
                  <p className="text-eyebrow text-fg-muted">How it works</p>
                  <h2
                    id="method-heading"
                    className="font-display text-title text-balance"
                  >
                    {headlines.method}
                  </h2>
                </div>
                <div className="flex flex-col gap-4">
                  {guide.method.map((paragraph) => (
                    <p key={paragraph} className="text-body text-fg-muted">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>
              <div className="min-w-0 lg:col-span-6 lg:col-start-7">
                <AlgorithmPseudocode algorithm={algorithm.slug} />
              </div>
            </div>
          </section>

          <section
            aria-labelledby="use-heading"
            className="px-page flex flex-col gap-12 pb-20 lg:gap-14 lg:pb-28"
          >
            <div className="flex flex-col gap-5">
              <p className="text-eyebrow text-fg-muted">When to use it</p>
              <h2
                id="use-heading"
                className="font-display text-title text-balance"
              >
                {headlines.use}
              </h2>
            </div>
            <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  ["Best for", guide.use.bestFor],
                  ["Works with", guide.use.worksWith],
                  ["Watch out for", guide.use.watchOut],
                  ["In animation", guide.use.animation],
                ] as const
              ).map(([label, text]) => (
                <li
                  key={label}
                  className="border-fg flex flex-col gap-2.5 border-t pt-4"
                >
                  <h3 className="text-body font-semibold">{label}</h3>
                  <p className="text-cta text-fg-muted leading-6">
                    <RichText parts={sentence(text)} />
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="compare-heading"
            className="bg-well px-page flex flex-col gap-12 py-20 lg:gap-14 lg:py-28"
          >
            <div className="grid gap-x-8 gap-y-5 lg:grid-cols-12 lg:items-end">
              <div className="flex flex-col gap-5 lg:col-span-7">
                <p className="text-eyebrow text-fg-muted">Compare</p>
                <h2 id="compare-heading" className="font-display text-title">
                  Next to its neighbors.
                </h2>
              </div>
              <div className="flex flex-col items-start gap-4 lg:col-span-4 lg:col-start-9">
                <p className="text-body text-fg-muted">
                  The middle of the terminal through four algorithms
                  {guide.compare.every(
                    ({ slug }) => !previewPalette(getAlgorithm(slug)!),
                  )
                    ? " in 1-bit"
                    : ""}
                  , enlarged 2× so every dot shows.
                </p>
                <Link href="/algorithms" className={`${textLink} text-sm`}>
                  Compare all {ALGORITHMS.length} →
                </Link>
              </div>
            </div>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 lg:grid-cols-4">
              {guide.compare.map(({ slug, look }) => {
                const other = getAlgorithm(slug)!;
                const here = slug === algorithm.slug;
                return (
                  <li
                    key={slug}
                    className="group relative flex flex-col gap-3.5"
                  >
                    <div className="relative aspect-square overflow-hidden">
                      <Image
                        src={other.preview}
                        alt={`The middle of the terminal specimen dithered with ${other.name} ${previewIn(other)}, enlarged 2×`}
                        width={PREVIEW_SIZE}
                        height={PREVIEW_SIZE}
                        unoptimized
                        className="pixelated absolute top-1/2 left-1/2 size-200 max-w-none"
                        style={{
                          translate: `-${PREVIEW_FOCUS.x * 100}% -${PREVIEW_FOCUS.y * 100}%`,
                        }}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                        <h3 className="text-cta font-medium">
                          {here ? (
                            other.shortName
                          ) : (
                            // Stretched over the whole card.
                            <Link
                              href={`/algorithms/${slug}`}
                              className={`group-hover:text-fg-strong after:absolute after:inset-0 ${focusRing}`}
                            >
                              {other.shortName}
                            </Link>
                          )}
                        </h3>
                        {here && (
                          <span className="text-readout text-fg-muted">
                            This page
                          </span>
                        )}
                      </div>
                      <p className="text-fg-muted text-sm leading-relaxed">
                        {look}
                      </p>
                      <p className="text-readout text-fg-subtle">
                        {methodSummary(slug)} · {animationLook(slug)}
                      </p>
                    </div>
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
            aria-label="More algorithms"
            className="border-line px-page grid border-t sm:grid-cols-2"
          >
            <PagerLink
              href="/algorithms"
              caption="← All algorithms"
              name={`${ALGORITHMS.length} algorithms`}
            />
            <PagerLink
              href={`/algorithms/${next.slug}`}
              caption={`Next · ${getCategory(next.category).name} →`}
              name={next.shortName}
              alignEnd
            />
          </nav>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}

/** Comparison table cell: how the algorithm decides, from the engine. */
function methodSummary(slug: AlgorithmId) {
  const method = getMethod(slug);
  if (method.kind === "diffusion" && method.variable) {
    return "Error to 3 neighbors, weights by gray level";
  }
  if (method.kind === "curve") return "Error along a Hilbert curve";
  if (method.kind === "dots") return "Error to later classes, 8×8 matrix";
  if (method.kind === "ordered" && method.mix === "knoll") {
    return "Mix of 16 palette colors, 4×4 matrix";
  }
  if (method.kind === "ordered" && method.mix === "yliluoma") {
    return "Two-color mix, 8×8 matrix";
  }
  if (method.kind === "diffusion") {
    const { taps, divisor } = method.kernel;
    const carried = taps.reduce((sum, [, , weight]) => sum + weight, 0);
    return `Error to ${taps.length} neighbors (${Math.round((carried / divisor) * 100)}% carried)`;
  }
  if (method.kind === "ordered") {
    const { size } = method.matrix();
    return `${size}×${size} threshold matrix`;
  }
  if (method.kind === "screen") {
    return method.draws === "dots"
      ? "Angled dot screen"
      : method.draws === "lines"
        ? "Angled line screen"
        : "Two angled line screens";
  }
  if (method.kind === "ascii") {
    return method.outline
      ? "A line character per edge cell, tone elsewhere"
      : "A character per cell, by tone";
  }
  return "Random threshold";
}

/** Comparison table cell: how the dots behave in animations. */
function animationLook(slug: AlgorithmId) {
  const method = getMethod(slug);
  // Dot diffusion's error stays near where it came from.
  if (method.kind === "dots") return "Flickers locally";
  return diffusesError(method) ? "Flickers" : "Stable";
}

/** "Medium" from "medium". */
function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Guide points begin in lowercase (they follow a label): start a sentence. */
function sentence(parts: readonly FaqPart[]): FaqPart[] {
  const [first, ...rest] = parts;
  return typeof first === "string" ? [capitalize(first), ...rest] : [...parts];
}
