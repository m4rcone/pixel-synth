import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
import { NextPage } from "@/components/next-page";
import { OpenImage, PageDrop } from "@/components/open-image";
import { PageSection, Questions } from "@/components/page-section";
import { SiteFooter } from "@/components/site-footer";
import { Strip } from "@/components/strip";
import { StructuredData } from "@/components/structured-data";
import { Button } from "@/components/ui/button";
import { focusRing } from "@/components/ui/link-styles";
import {
  ALGORITHMS,
  ditheringName,
  getAlgorithm,
  getCategory,
  previewPalette,
  type Algorithm,
  type AlgorithmId,
} from "@/lib/algorithms";
import {
  algorithmTexture,
  getGuide,
  guideTitle,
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

type Params = { slug: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return ALGORITHMS.map(({ slug }) => ({ slug }));
}

/** "Atkinson dithering", "Random dithering". */
const heading = ({ shortName }: Algorithm) =>
  `${ditheringName({ name: shortName })} dithering`;

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const algorithm = getAlgorithm((await params).slug);
  if (!algorithm) return {};
  return pageMetadata({
    locale: "en",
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

  const { slug, shortName } = algorithm;
  const guide = getGuide(algorithm);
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
      headline: heading(algorithm),
      description: guide.description,
      url: absoluteUrl(path),
      image: absoluteUrl(specimen(slug)),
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
      dateModified: pageUpdated(path),
    },
    breadcrumbStructuredData("en", [
      { name: "Algorithms", path: "/algorithms" },
      { name: algorithm.name, path },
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
            trail={[{ label: "Algorithms", href: "/algorithms" }]}
            page={shortName}
            heading={heading(algorithm)}
            lead={guide.intro}
            actions={
              <>
                <OpenImage href={tryHref}>Choose an image</OpenImage>
                <Button asChild variant="outline" size="lg">
                  <Link href={specimenHref(slug, picture.width)}>
                    Open this one
                  </Link>
                </Button>
              </>
            }
            note="It opens in the editor with this algorithm, and stays on your device."
          >
            <Compare
              original={{
                src: SPECIMEN_ORIGINAL,
                alt: "The marble bust before dithering, under two colored lights",
              }}
              result={{ src: picture.src, alt: specimenAlt(slug, "en") }}
              width={picture.width}
              height={picture.height}
              fine={inCharacters(slug)}
              focus={{ x: 0.3, y: 0.18 }}
              start={34}
              sizes="(width >= 64rem) 75vw, 100vw"
              className="h-cover"
            />
          </Cover>

          <Method algorithm={algorithm} guide={guide} />
          <Use guide={guide} />
          <Neighbors algorithm={algorithm} guide={guide} />

          {works.length > 1 && (
            <div className="pt-24 lg:pt-36">
              <Strip id="works-title" title={`Made with ${shortName}`}>
                {works.map((work) => (
                  <StripWork locale="en" key={work.slug} work={work} />
                ))}
              </Strip>
            </div>
          )}

          <Questions locale="en" faq={guide.faq} />
          <NextPage
            locale="en"
            label="Next algorithm"
            name={next.shortName}
            line={algorithmTexture(next)}
            href={`/algorithms/${next.slug}`}
            picture={{ ...largeSpecimen(next.slug), focus: { y: 0.25 } }}
          />
        </article>
      </main>
      <SiteFooter locale="en" />
    </>
  );
}

/** How it decides each pixel: in words, as a diagram and in code. */
function Method({
  algorithm,
  guide,
}: {
  algorithm: Algorithm;
  guide: AlgorithmGuide;
}) {
  const { slug, author, year } = algorithm;
  const facts = [
    ...(author
      ? [
          {
            label: /&|,|\band\b|^Various/.test(author) ? "Authors" : "Author",
            value: author.replace(" & ", " and "),
          },
        ]
      : []),
    ...(year ? [{ label: "Published", value: year }] : []),
    { label: "Family", value: getCategory(algorithm.category).name },
    ...methodFacts(slug),
    { label: "Complexity", value: capitalize(algorithm.complexity) },
    { label: "In animation", value: animationLook(slug) },
  ];

  return (
    <section
      aria-labelledby="method-title"
      className="px-page grid gap-x-6 gap-y-10 pt-20 lg:grid-cols-12 lg:pt-32"
    >
      <h2 id="method-title" className="font-display text-title lg:col-span-4">
        How it works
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
        <MethodDiagram algorithm={slug} />
      </div>
      <div className="min-w-0 pt-4 lg:col-span-7 lg:pt-10">
        <AlgorithmPseudocode algorithm={slug} />
      </div>
    </section>
  );
}

function Use({ guide }: { guide: AlgorithmGuide }) {
  const { bestFor, worksWith, watchOut, animation } = guide.use;
  const rows = [
    ["Best for", bestFor],
    ["Goes with", worksWith],
    ["Watch out for", watchOut],
    ["In a GIF", animation],
  ] as const;
  return (
    <PageSection id="use-title" title="When to use it">
      <dl className="border-line border-b">
        {rows.map(([label, text]) => (
          <div
            key={label}
            className="border-line grid gap-x-6 gap-y-1.5 border-t py-5 sm:grid-cols-4"
          >
            <dt className="font-medium">{label}</dt>
            <dd className="text-fg-muted leading-relaxed sm:col-span-3">
              <RichText locale="en" parts={sentence(text)} />
            </dd>
          </div>
        ))}
      </dl>
    </PageSection>
  );
}

/** The same face through it and the ones it is weighed against. */
function Neighbors({
  algorithm,
  guide,
}: {
  algorithm: Algorithm;
  guide: AlgorithmGuide;
}) {
  return (
    <section aria-labelledby="compare-title" className="pt-24 lg:pt-36">
      <h2
        id="compare-title"
        className="font-display text-title px-page mb-10 lg:mb-14"
      >
        Next to its neighbors
      </h2>
      <ul className="mx-auto grid max-w-400 grid-cols-2 gap-y-10 lg:grid-cols-4">
        {guide.compare.map(({ slug, look }) => {
          const other = getAlgorithm(slug)!;
          return (
            <li key={slug} className="group relative">
              <CrispPicture
                src={specimen(slug)}
                alt={specimenAlt(slug, "en")}
                {...SPECIMEN_SIZE}
                focus={{ x: 0.25, y: 0.25 }}
                double={!inCharacters(slug)}
                className="aspect-4/5"
              />
              <div className="px-4 pt-3.5">
                <h3 className="font-medium">
                  {other === algorithm ? (
                    other.shortName
                  ) : (
                    <Link
                      href={`/algorithms/${slug}`}
                      className={cn(
                        "group-hover:underline group-hover:underline-offset-4 after:absolute after:inset-0",
                        focusRing,
                      )}
                    >
                      {other.shortName}
                    </Link>
                  )}
                </h3>
                <p className="text-fg-muted mt-1 text-sm leading-relaxed">
                  {look}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** How the dots behave from one frame of a GIF to the next. */
function animationLook(slug: AlgorithmId) {
  const method = getMethod(slug);
  // Dot diffusion's error stays near where it came from.
  if (method.kind === "dots") return "Flickers locally";
  // An edge right at the bar it has to pass comes and goes.
  if (slug === "edge-ascii") return "Mostly stable";
  return diffusesError(method) ? "Flickers" : "Stable";
}

/** "Medium" from "medium", past an opening quote; "1-bit" stays as it is. */
const capitalize = (text: string) =>
  text.replace(/^[^\p{L}\d]*\p{L}/u, (start) => start.toUpperCase());

/** Guide points begin in lowercase (they follow a label): start a sentence. */
function sentence(parts: readonly FaqPart[]): FaqPart[] {
  const [first, ...rest] = parts;
  return typeof first === "string" ? [capitalize(first), ...rest] : [...parts];
}
