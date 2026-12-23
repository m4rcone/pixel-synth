import type { Metadata } from "next";
import Link from "next/link";
import { CrispPicture } from "@/components/crisp-picture";
import { DiffusionDemo } from "@/components/diffusion-demo";
import { RichText } from "@/components/faq-list";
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
import {
  ALGORITHMS,
  algorithmsByCategory,
  type Algorithm,
  type AlgorithmId,
} from "@/lib/algorithms";
import { algorithmTexture } from "@/lib/algorithm-guides";
import { faqStructuredData, type FaqEntry, type FaqPart } from "@/lib/faq";
import { fitTitle } from "@/lib/fit-title";
import { breadcrumbStructuredData, pageMetadata } from "@/lib/site";
import { absoluteUrl, siteConfig } from "@/lib/site-config";
import { specimen, SPECIMEN_SIZE, specimenAlt } from "@/lib/specimens";
import { cn } from "@/lib/utils";

const description = `Compare ${ALGORITHMS.length} dithering algorithms on the same portrait: Floyd–Steinberg, Atkinson, Bayer, blue noise, halftone, ASCII and more, each with how it works.`;

export const metadata: Metadata = pageMetadata({
  locale: "en",
  title: "Dithering Algorithms Compared",
  description,
  path: "/algorithms",
});

const algorithm = (slug: AlgorithmId): FaqPart => ({
  text: ALGORITHMS.find((entry) => entry.slug === slug)!.shortName,
  href: `/algorithms/${slug}`,
});

const effect = (id: string, text: string): FaqPart => ({
  text,
  href: `/effects/${id}`,
});

/** Where to start, by what the picture is for. */
const PICKS: { use: string; text: FaqPart[] }[] = [
  {
    use: "A photo in one color",
    text: [
      algorithm("floyd-steinberg"),
      " keeps gradients and fine detail. ",
      algorithm("atkinson"),
      " lets go of some of both for more contrast, the look of the first Macintosh.",
    ],
  },
  {
    use: "A GIF",
    text: [
      algorithm("bayer-4-4"),
      " or ",
      algorithm("blue-noise"),
      ". Their dots stay where they are from one frame to the next, while error diffusion flickers.",
    ],
  },
  {
    use: "A poster, a shirt or a riso print",
    text: [
      algorithm("halftone"),
      ", ",
      algorithm("line-screen"),
      " or ",
      algorithm("cross-hatch"),
      ". You set the size and the angle of the screen, and it exports as vectors with a layer per ink.",
    ],
  },
  {
    use: "Pixel art",
    text: [
      algorithm("bayer-2-2"),
      " or ",
      algorithm("bayer-4-4"),
      ", with a small palette and a small Output size, so each dot shows.",
    ],
  },
  {
    use: "Many colors out of a few",
    text: [
      algorithm("yliluoma"),
      " and ",
      algorithm("knoll"),
      " look for mixes of the palette’s colors that come close to each pixel, then lay them out on a grid.",
    ],
  },
  {
    use: "A laser engraver",
    text: [
      algorithm("stucki"),
      " or ",
      algorithm("atkinson"),
      ": crisp dots, well apart, that a laser can burn one by one.",
    ],
  },
  {
    use: "Text",
    text: [
      algorithm("ascii"),
      " draws with characters, and ",
      algorithm("edge-ascii"),
      " also traces the outlines. Either can be copied as text or saved as a .txt file.",
    ],
  },
];

const FAQ: FaqEntry[] = [
  {
    question:
      "What is the difference between error diffusion and ordered dithering?",
    answer: [
      "Error diffusion rounds a pixel to the nearest color and hands the difference to the pixels after it, so dots gather wherever the image needs them. Ordered dithering compares each pixel with a fixed grid of thresholds, which gives a regular pattern. The first looks organic and keeps more detail; the second is graphic, and holds still in a GIF.",
    ],
  },
  {
    question: "Which dithering algorithm is best?",
    answer: [
      "It depends on what the picture is for. For a photograph, ",
      algorithm("floyd-steinberg"),
      " is the usual first choice, and ",
      algorithm("ostromoukhov"),
      " gives a more even grain without its worm-like streaks. The surest way is to try them: the editor shows each one on your image as you move down its list.",
    ],
  },
  {
    question: "Is halftone a kind of dithering?",
    answer: [
      "Yes. Both draw a tone with dots of a few colors. Dithering usually changes how many dots there are, all the size of a pixel, while a halftone keeps them on a grid and changes how large each one is. PixelSynth does both. See the ",
      effect("halftone", "halftone effect"),
      ".",
    ],
  },
];

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Dithering algorithms | ${siteConfig.name}`,
    url: absoluteUrl("/algorithms"),
    description,
    inLanguage: "en",
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: ALGORITHMS.length,
      itemListElement: ALGORITHMS.map((entry, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/algorithms/${entry.slug}`),
        name: entry.name,
        description: entry.description,
        image: absoluteUrl(specimen(entry.slug)),
      })),
    },
  },
  breadcrumbStructuredData("en", [{ name: "Algorithms", path: "/algorithms" }]),
  faqStructuredData(FAQ),
];

export default function AlgorithmsPage() {
  const families = algorithmsByCategory();
  const headings = families.map(({ name }) => name);

  return (
    <>
      <StructuredData data={structuredData} />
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
              Dithering algorithms, on the same face
            </h1>
            <div className="flex flex-col items-start gap-6 lg:col-span-5">
              <p className="text-body text-fg-muted max-w-xl">
                One marble bust through all {ALGORITHMS.length}. What changes is
                where the dots go: handed on from pixel to pixel, set by a grid
                or by noise, grown into a print screen, or turned into
                characters.
              </p>
              <OpenImage>Try them on your image</OpenImage>
            </div>
          </header>
          <SectionFilterBar
            label="Show algorithms"
            total={ALGORITHMS.length}
            options={families.map(({ id, name, algorithms }) => ({
              id,
              name,
              count: algorithms.length,
              status: `Showing the ${algorithms.length} ${name} algorithms`,
            }))}
          />
          {/* A column is a quarter of the page, less the text's padding. */}
          {families.map(({ id, name, description, algorithms }) => (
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
                  {name}
                </h2>
                <p className="text-fg-muted lg:text-cta max-w-md text-sm leading-relaxed">
                  {description}
                </p>
              </div>
              <ul className="contents">
                {algorithms.map((entry) => (
                  <Specimen key={entry.slug} algorithm={entry} />
                ))}
              </ul>
            </FilterSection>
          ))}
        </SectionFilter>

        <PageSection id="picks-title" title="Which one to start with">
          <dl className="border-line border-b">
            {PICKS.map(({ use, text }) => (
              <div
                key={use}
                className="border-line grid gap-x-6 gap-y-1.5 border-t py-5 sm:grid-cols-3"
              >
                <dt className="font-medium">{use}</dt>
                <dd className="text-fg-muted leading-relaxed sm:col-span-2">
                  <RichText locale="en" parts={text} />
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
              Error diffusion, one pixel at a time
            </h2>
            <p className="text-body text-fg-muted">
              Each pixel turns black or white, and what that changed in
              brightness goes to neighbors still to come. Pick another way to
              share it and the texture changes.
            </p>
          </DiffusionDemo>
        </section>

        <Questions locale="en" faq={FAQ} className="pb-24 lg:pb-36" />
      </main>
      <SiteFooter locale="en" />
    </>
  );
}

/** The bust through an algorithm. Its anchor is a public URL. */
function Specimen({ algorithm }: { algorithm: Algorithm }) {
  const { slug, shortName } = algorithm;
  return (
    <li
      id={`algorithm-${slug}`}
      className="group relative scroll-mt-(--header-height) pb-8 lg:pb-10"
    >
      <CrispPicture
        src={specimen(slug)}
        alt={specimenAlt(slug, "en")}
        {...SPECIMEN_SIZE}
        focus={{ x: 0.3, y: 0.35 }}
        fine
        className="aspect-4/5"
      />
      <div className="px-4 pt-3.5">
        <h3 className="font-medium">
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
        <p className="text-fg-muted mt-1 text-sm leading-relaxed">
          {algorithmTexture(algorithm)}
        </p>
      </div>
    </li>
  );
}
