import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { StripWork } from "@/components/hang";
import { OpenImage, PageDrop } from "@/components/open-image";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { RecipePanel } from "@/components/recipe-panel";
import { SiteFooter } from "@/components/site-footer";
import { Strip } from "@/components/strip";
import { StructuredData } from "@/components/structured-data";
import { Button, buttonVariants } from "@/components/ui/button";
import { textLink } from "@/components/ui/link-styles";
import { WorkViewer } from "@/components/work-viewer";
import { getEffectGuide } from "@/lib/effect-guides";
import { effectHref, effectName, type EffectId } from "@/lib/effects";
import { HUNG_WORKS, onFloor } from "@/lib/gallery-wall";
import { lookHref } from "@/lib/look-link";
import { breadcrumbStructuredData, pageMetadata } from "@/lib/site";
import { absoluteUrl, siteConfig } from "@/lib/site-config";
import {
  getWorkGuide,
  isMadeHere,
  workAlt,
  workCaption,
  type WorkGuide,
} from "@/lib/work-guides";
import {
  getWork,
  isAnimated,
  isTransparent,
  workCard,
  workDownload,
  workOriginal,
  workResult,
  WORKS,
  workScale,
  workSettings,
  worksWith,
} from "@/lib/works";

type Params = { slug: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return WORKS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const work = getWork((await params).slug);
  if (!work) return {};
  const { shows } = getWorkGuide(work.slug);
  const effect = effectName(work.effect, "en").replace(/\b[a-z]/g, (letter) =>
    letter.toUpperCase(),
  );
  return pageMetadata({
    locale: "en",
    title: `${work.title}: ${effect} and Its Settings`,
    description: `${shows}. ${workCaption(work, "en")}. With the original and every setting.`,
    path: `/gallery/${work.slug}`,
  });
}

const LICENSES: Record<NonNullable<WorkGuide["license"]>, string> = {
  CC0: "https://creativecommons.org/publicdomain/zero/1.0/",
  "Public domain": "https://creativecommons.org/publicdomain/mark/1.0/",
};

export default async function WorkPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const work = getWork((await params).slug);
  if (!work) notFound();

  const guide = getWorkGuide(work.slug);
  const path = `/gallery/${work.slug}`;
  const result = workResult(work);
  const { width, height } = result;
  const settings = workSettings(work);
  const download = workDownload(work);
  // As the wall hangs them; the ends wrap around.
  const count = HUNG_WORKS.length;
  const place = HUNG_WORKS.indexOf(work);
  const previous = HUNG_WORKS[(place - 1 + count) % count];
  const next = HUNG_WORKS[(place + 1) % count];
  const more = onFloor(
    worksWith(work.effect).filter((other) => other !== work),
  );

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "ImageObject",
      name: work.title,
      description: `${guide.shows}. ${workCaption(work, "en")}.`,
      url: absoluteUrl(path),
      contentUrl: absoluteUrl(result.src),
      thumbnailUrl: absoluteUrl(workCard(work).src),
      encodingFormat: isAnimated(work) ? "image/gif" : "image/png",
      creditText: isMadeHere(work)
        ? guide.by
        : `${guide.by}, dithered with ${siteConfig.name}`,
      ...(guide.sources.length > 0 && {
        isBasedOn: guide.sources.map(({ name, href }) => ({
          "@type": "CreativeWork",
          name,
          url: href,
          ...(guide.license && { license: LICENSES[guide.license] }),
        })),
      }),
      isPartOf: {
        "@type": "CollectionPage",
        name: "Gallery",
        url: absoluteUrl("/gallery"),
      },
    },
    breadcrumbStructuredData("en", [
      { name: "Gallery", path: "/gallery" },
      { name: work.title, path },
    ]),
  ];

  return (
    <>
      <StructuredData data={structuredData} />
      <PageDrop href={lookHref(settings, result)} />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative focus:outline-hidden"
      >
        <article
          aria-labelledby="work-title"
          className="border-line border-b lg:flex"
        >
          <div className="lg:sticky lg:top-(--header-height) lg:min-w-0 lg:flex-1 lg:self-start">
            <WorkViewer
              result={result}
              original={workOriginal(work)}
              width={width}
              height={height}
              maxScale={workScale(work)}
              animated={isAnimated(work)}
              transparent={isTransparent(work)}
              alt={workAlt(work, "en")}
              originalAlt={`${guide.shows}, before the effect`}
            />
          </div>

          <div className="border-line flex flex-col gap-7 px-(--gutter) pt-6 pb-14 lg:w-108 lg:shrink-0 lg:border-l lg:px-8 lg:pb-16">
            <div className="flex items-center justify-between gap-4">
              <PageBreadcrumb
                locale="en"
                trail={[{ label: "Gallery", href: "/gallery" }]}
                page={work.title}
              />
              <nav aria-label="Works" className="flex shrink-0 gap-1.5">
                <Link
                  href={`/gallery/${previous.slug}`}
                  aria-label={`Previous work: ${previous.title}`}
                  className={buttonVariants({ variant: "quiet", size: "icon" })}
                >
                  <ChevronLeft aria-hidden="true" />
                </Link>
                <Link
                  href={`/gallery/${next.slug}`}
                  aria-label={`Next work: ${next.title}`}
                  className={buttonVariants({ variant: "quiet", size: "icon" })}
                >
                  <ChevronRight aria-hidden="true" />
                </Link>
              </nav>
            </div>

            <div>
              <h1
                id="work-title"
                tabIndex={-1}
                className="font-display text-title text-balance focus:outline-hidden"
              >
                {work.title}
              </h1>
              <p className="text-fg-muted mt-2">{guide.by}</p>
              <p className="mt-5 leading-relaxed">{guide.blurb}</p>
            </div>

            <RecipePanel locale="en" settings={settings} size={result} />

            <div className="flex flex-wrap gap-2.5">
              <Button asChild>
                <Link href={`/editor?work=${work.slug}`}>
                  Open in the editor
                </Link>
              </Button>
              <OpenImage
                href={lookHref(settings, result)}
                variant="outline"
                size="default"
              >
                {isAnimated(work) ? "Use on my GIF" : "Use on my image"}
              </OpenImage>
              <Button asChild variant="quiet">
                <a href={download.href} download={download.name}>
                  Download {download.format}
                </a>
              </Button>
            </div>

            <Credits guide={guide} effect={work.effect} />
          </div>
        </article>

        <div className="py-20 lg:py-32">
          <Strip
            id="more-title"
            title={getEffectGuide(work.effect, "en").worksTitle}
          >
            {more.map((other) => (
              <StripWork locale="en" key={other.slug} work={other} />
            ))}
          </Strip>
        </div>
      </main>
      <SiteFooter locale="en" />
    </>
  );
}

/** Where the picture comes from, and the page of the effect on it. */
function Credits({ guide, effect }: { guide: WorkGuide; effect: EffectId }) {
  const { sources, license, fullTitle } = guide;
  return (
    <div className="text-fg-muted flex flex-col gap-2 text-sm leading-relaxed">
      <p>
        How to do this with an image of yours:{" "}
        <Link href={effectHref(effect)} className={textLink}>
          {effectName(effect, "en")}
        </Link>
        .
      </p>
      {sources.length > 0 && (
        <p>
          {fullTitle ? `“${fullTitle}”, from ` : "Source: "}
          {sources.map(({ name, href }, n) => (
            <span key={href}>
              {n > 0 && (n === sources.length - 1 ? " and " : ", ")}
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={textLink}
              >
                {name}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </span>
          ))}
          {license && (
            <>
              ,{" "}
              <a
                href={LICENSES[license]}
                target="_blank"
                rel="noopener noreferrer"
                className={textLink}
              >
                {license}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </>
          )}
          .
        </p>
      )}
    </div>
  );
}
