import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Compare } from "@/components/compare";
import { CrispPicture } from "@/components/crisp-picture";
import { Cover } from "@/components/cover";
import { StripWork } from "@/components/hang";
import { AlgorithmLinks, PaletteLinks } from "@/components/library-links";
import { Loop } from "@/components/loop";
import { OpenImage, PageDrop } from "@/components/open-image";
import { NextPage } from "@/components/next-page";
import { PageSection, Questions } from "@/components/page-section";
import { RecipePanel } from "@/components/recipe-panel";
import { SiteFooter } from "@/components/site-footer";
import { Strip } from "@/components/strip";
import { StructuredData } from "@/components/structured-data";
import { Button } from "@/components/ui/button";
import { getAlgorithm } from "@/lib/algorithms";
import { getEffectGuide, type EffectGuide } from "@/lib/effect-guides";
import { EFFECTS, effectHref, getEffect, type Effect } from "@/lib/effects";
import { faqStructuredData } from "@/lib/faq";
import {
  EFFECT_FIGURES,
  figureHref,
  figureSettings,
  figureWork,
  GIF_FIGURE,
} from "@/lib/figures";
import { onFloor } from "@/lib/gallery-wall";
import { lookHref } from "@/lib/look-link";
import { recipeCaption } from "@/lib/recipe";
import {
  absoluteUrl,
  breadcrumbStructuredData,
  pageMetadata,
  pageUpdated,
  siteConfig,
} from "@/lib/site";
import { cn } from "@/lib/utils";
import { getWorkGuide, workAlt } from "@/lib/work-guides";
import {
  getWork,
  isAnimated,
  workOriginal,
  workResult,
  workSettings,
  worksWith,
  type Work,
} from "@/lib/works";

type Params = { slug: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return EFFECTS.map(({ id }) => ({ slug: id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const effect = getEffect((await params).slug);
  if (!effect) return {};
  const { title, description } = getEffectGuide(effect.id);
  return pageMetadata({ title, description, path: effectHref(effect.id) });
}

export default async function EffectPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const effect = getEffect((await params).slug);
  if (!effect) notFound();

  const guide = getEffectGuide(effect.id);
  const cover = getWork(guide.cover.work)!;
  const more = onFloor(worksWith(effect.id).filter((work) => work !== cover));
  const next = EFFECTS[(EFFECTS.indexOf(effect) + 1) % EFFECTS.length];
  const nextGuide = getEffectGuide(next.id);
  const path = effectHref(effect.id);

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: guide.heading,
      description: guide.description,
      url: absoluteUrl(path),
      image: absoluteUrl(workResult(cover).still),
      inLanguage: "en",
      isPartOf: {
        "@type": "CollectionPage",
        name: "Effects",
        url: absoluteUrl("/effects"),
      },
      author: {
        "@type": "Person",
        name: siteConfig.creator,
        url: siteConfig.links.github,
      },
      dateModified: pageUpdated(path),
    },
    breadcrumbStructuredData([
      { name: "Effects", path: "/effects" },
      { name: effect.name, path },
    ]),
    faqStructuredData(guide.faq),
  ];

  return (
    <>
      <StructuredData data={structuredData} />
      <PageDrop href={lookHref(workSettings(cover), workResult(cover))} />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative focus:outline-hidden"
      >
        <article>
          <EffectCover effect={effect} guide={guide} work={cover} />
          {guide.recipes.length > 0 ? (
            <Recipes guide={guide} />
          ) : (
            <HoldingStill />
          )}
          <Steps guide={guide} />
          <Files guide={guide} />

          <div className="pt-24 lg:pt-36">
            <Strip id="works-title" title={guide.worksTitle}>
              {more.map((work) => (
                <StripWork key={work.slug} work={work} />
              ))}
            </Strip>
          </div>

          <Questions faq={guide.faq} />
          <Related guide={guide} />
          <NextPage
            label="Next effect"
            name={next.name}
            line={nextGuide.line}
            href={effectHref(next.id)}
            picture={{
              ...workResult(getWork(nextGuide.cover.work)!),
              src: workResult(getWork(nextGuide.cover.work)!).still,
              focus: nextGuide.cover.focus,
            }}
          />
        </article>
      </main>
      <SiteFooter />
    </>
  );
}

/** The effect on a work of the gallery's, beside the image it came from. */
function EffectCover({
  effect,
  guide,
  work,
}: {
  effect: Effect;
  guide: EffectGuide;
  work: Work;
}) {
  const { src, still, width, height } = workResult(work);
  const original = workOriginal(work);
  const { focus, fine, split } = guide.cover;
  const picture = { width, height, focus, className: "h-cover" };

  return (
    <Cover
      trail={[{ label: "Effects", href: "/effects" }]}
      page={effect.name}
      heading={guide.heading}
      lead={guide.lead}
      actions={
        <>
          <OpenImage href={lookHref(workSettings(work), { width, height })}>
            {isAnimated(work) ? "Choose a GIF" : "Choose an image"}
          </OpenImage>
          <Button asChild variant="outline" size="lg">
            <Link href={`/editor?work=${work.slug}`}>Open this one</Link>
          </Button>
        </>
      }
      note="It opens in the editor with these settings, and stays on your device."
    >
      {isAnimated(work) ? (
        <Loop src={src} still={still} alt={workAlt(work)} {...picture} />
      ) : (
        <Compare
          original={{
            src: original.src,
            alt: `${getWorkGuide(work.slug).shows}, before the effect`,
          }}
          result={{ src, alt: workAlt(work) }}
          sizes="(width >= 64rem) 75vw, 150vw"
          fine={fine}
          start={split}
          {...picture}
        />
      )}
    </Cover>
  );
}

/** Settings to start from: a picture each, and the panel as it was set. */
function Recipes({ guide }: { guide: EffectGuide }) {
  return (
    <section aria-labelledby="recipes-title" className="px-page pt-20 lg:pt-32">
      <h2 id="recipes-title" className="font-display text-title">
        Settings to start from
      </h2>
      <ul className="mt-10 grid gap-x-10 gap-y-16 lg:mt-14 lg:grid-cols-3">
        {guide.recipes.map(({ figure: id, name, text }) => {
          const figure = EFFECT_FIGURES[id];
          const settings = figureSettings(figure);
          const { width, height } = figure;
          const { shows } = getWorkGuide(figureWork(figure).slug);
          return (
            <li
              key={id}
              className="flex flex-col gap-6 lg:row-span-4 lg:grid lg:grid-rows-subgrid"
            >
              <CrispPicture
                src={figure.src}
                width={width}
                height={height}
                alt={`${shows}: ${recipeCaption(settings)}`}
                className="aspect-4/5"
              />
              <div>
                <h3 className="font-display text-heading">{name}</h3>
                <p className="text-fg-muted mt-2 leading-relaxed">{text}</p>
              </div>
              <RecipePanel settings={settings} size={{ width, height }} />
              <div className="flex flex-wrap gap-2.5">
                <OpenImage
                  href={lookHref(settings, { width, height })}
                  size="default"
                >
                  Use on my image
                </OpenImage>
                <Button asChild variant="quiet">
                  <Link href={figureHref(figure)}>Open this one</Link>
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** For a GIF, the choice that matters: one animation, dithered both ways. */
function HoldingStill() {
  const { width, height, versions, work } = GIF_FIGURE;
  const { shows } = getWorkGuide(work);
  const sides = [
    {
      algorithm: "bayer-4-4",
      name: "Bayer 4×4 holds still",
      text: "An ordered dither decides each pixel by its place on a grid. What doesn’t move in the GIF doesn’t move in the dots either.",
    },
    {
      algorithm: "floyd-steinberg",
      name: "Floyd–Steinberg shimmers",
      text: "Error diffusion hands what is left over from pixel to pixel, so one change moves the dots of the whole frame. It flickers like old film.",
    },
  ] as const;
  return (
    <section aria-labelledby="still-title" className="px-page pt-20 lg:pt-32">
      <h2
        id="still-title"
        className="font-display text-title max-w-3xl text-balance"
      >
        Decide whether the dots should move
      </h2>
      <ul className="mt-10 grid gap-x-6 gap-y-12 lg:mt-14 lg:grid-cols-2 xl:gap-x-0">
        {sides.map(({ algorithm, name, text }) => (
          <li key={algorithm}>
            <Loop
              src={`${versions[algorithm]}.gif`}
              still={`${versions[algorithm]}.png`}
              width={width}
              height={height}
              alt={`${shows}, in black and white with ${getAlgorithm(algorithm)!.name}`}
              whole={2}
              className="xl:w-150"
            />
            <h3 className="font-display text-heading mt-4">{name}</h3>
            <p className="text-fg-muted mt-2 max-w-xl leading-relaxed">
              {text}
            </p>
            <OpenImage
              href={`/editor?algorithm=${algorithm}`}
              variant="quiet"
              size="default"
              className="mt-5"
            >
              Use on my GIF
            </OpenImage>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Steps({ guide }: { guide: EffectGuide }) {
  return (
    <section aria-labelledby="steps-title" className="px-page pt-24 lg:pt-36">
      <h2 id="steps-title" className="font-display text-title">
        {guide.stepsTitle}
      </h2>
      <ol
        className={cn(
          "mt-8 grid gap-x-6 sm:grid-cols-2 lg:mt-12",
          guide.steps.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4",
        )}
      >
        {guide.steps.map(({ title, text }, n) => (
          <li
            key={title}
            className="border-line flex gap-x-5 border-t py-5 lg:flex-col lg:gap-y-10"
          >
            <span
              aria-hidden="true"
              className="font-pixel text-title w-9 shrink-0 leading-none"
            >
              {n + 1}
            </span>
            <div>
              <h3 className="text-cta font-medium">{title}</h3>
              <p className="text-fg-muted mt-1.5 text-sm leading-relaxed">
                {text}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** What to export, by where it is going. */
function Files({ guide }: { guide: EffectGuide }) {
  return (
    <section aria-labelledby="files-title" className="px-page pt-24 lg:pt-36">
      <h2 id="files-title" className="font-display text-title">
        Which file to save
      </h2>
      <dl className="border-line mt-8 border-b lg:mt-12">
        {guide.files.map(({ use, save, text }) => (
          <div
            key={use}
            className="border-line grid gap-x-6 gap-y-2 border-t py-6 lg:grid-cols-12 lg:items-baseline"
          >
            <dt className="font-display text-heading lg:col-span-5">{use}</dt>
            <dd className="flex flex-col items-start gap-x-6 gap-y-2 lg:col-span-7 lg:grid lg:grid-cols-7">
              <span className="border-line-strong text-label rounded-full border px-3 py-1 lg:justify-self-start">
                {save}
              </span>
              <span className="text-fg-muted leading-relaxed lg:col-span-6">
                {text}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** The algorithms and palettes behind it, with their own pages. */
function Related({ guide }: { guide: EffectGuide }) {
  return (
    <PageSection id="related-title" title="Go further">
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2">
        <div>
          <h3 className="text-section pb-3">Algorithms</h3>
          <AlgorithmLinks slugs={guide.algorithms} />
        </div>
        <div>
          <h3 className="text-section pb-3">Palettes</h3>
          <PaletteLinks ids={guide.palettes} />
        </div>
      </div>
    </PageSection>
  );
}
