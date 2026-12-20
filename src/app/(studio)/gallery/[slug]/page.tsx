import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { StructuredData } from "@/components/structured-data";
import { Button, buttonVariants } from "@/components/ui/button";
import { focusRing, textLink } from "@/components/ui/link-styles";
import { WorkCard } from "@/components/work-card";
import { WorkViewer } from "@/components/work-viewer";
import {
  absoluteUrl,
  breadcrumbStructuredData,
  pageMetadata,
  siteConfig,
} from "@/lib/site";
import { cn } from "@/lib/utils";
import { getWorkGuide, type WorkGuide } from "@/lib/work-guides";
import {
  getWork,
  getWorkCategory,
  isAnimated,
  isTransparent,
  workCard,
  workDownload,
  workOriginal,
  workResult,
  WORKS,
  workScale,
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
  const guide = getWorkGuide(work.slug)!;
  return pageMetadata({
    title: `${work.title}, dithered`,
    description: `${work.title} (${guide.by}) dithered in ${siteConfig.name}: ${work.short}. Open it in the editor with its settings, then make it yours.`,
    path: `/gallery/${work.slug}`,
  });
}

const LICENSES: Record<WorkGuide["license"], string> = {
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

  const guide = getWorkGuide(work.slug)!;
  const category = getWorkCategory(work.category);
  const path = `/gallery/${work.slug}`;
  const result = workResult(work);
  const original = workOriginal(work);
  const download = workDownload(work);
  const count = WORKS.length;
  const index = WORKS.indexOf(work);
  // The ends wrap around.
  const previous = WORKS[(index - 1 + count) % count];
  const next = WORKS[(index + 1) % count];
  const more = [1, 2, 3].map((step) => WORKS[(index + step) % count]);

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "ImageObject",
      name: work.title,
      description: guide.blurb,
      url: absoluteUrl(path),
      contentUrl: absoluteUrl(result.src),
      thumbnailUrl: absoluteUrl(workCard(work).src),
      encodingFormat: isAnimated(work) ? "image/gif" : "image/png",
      creditText: `${guide.by}, dithered with ${siteConfig.name}`,
      isBasedOn: {
        "@type": "CreativeWork",
        name: guide.fullTitle ?? work.title,
        creditText: guide.by,
        url: guide.source.href,
        license: LICENSES[guide.license],
      },
      isPartOf: {
        "@type": "CollectionPage",
        name: "Gallery",
        url: absoluteUrl("/gallery"),
      },
    },
    breadcrumbStructuredData([
      { name: "Gallery", path: "/gallery" },
      { name: work.title, path },
    ]),
  ];

  return (
    <>
      <StructuredData data={structuredData} />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative focus:outline-hidden"
      >
        <div className="px-page border-line flex items-center justify-between gap-4 border-b py-4">
          <nav aria-label="Breadcrumb">
            <ol className="text-readout text-fg-muted flex flex-wrap items-center gap-x-2 gap-y-1">
              <li>
                <Link href="/gallery" className={cn(textLink, "rounded-sm")}>
                  Gallery
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>{category.name}</li>
            </ol>
          </nav>
          <nav aria-label="Works" className="flex shrink-0 items-center gap-2">
            <p className="text-readout text-fg-muted mr-2">
              {index + 1} of {count}
            </p>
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

        <article
          aria-labelledby="work-title"
          className="px-page flex flex-wrap gap-x-14 gap-y-10 pt-12 pb-20 lg:pb-28"
        >
          <div className="min-w-0 grow basis-160">
            <WorkViewer
              result={result}
              original={original}
              maxScale={workScale(work)}
              animated={isAnimated(work)}
              transparent={isTransparent(work)}
              alt={`${work.title}, ${guide.by}, dithered: ${work.short}`}
              originalAlt={`${work.title}, the source image before dithering`}
            />
          </div>

          <div className="min-w-0 basis-95">
            <p className="text-eyebrow text-fg-muted">
              {category.singular} · {guide.license}
            </p>
            <h1
              id="work-title"
              tabIndex={-1}
              className="font-display text-title mt-4 text-balance focus:outline-hidden"
            >
              {work.title}
            </h1>
            <p className="text-body text-fg mt-3">{guide.by}</p>
            <p className="text-body text-fg-muted mt-5">{guide.blurb}</p>

            <dl className="border-line mt-7 border-t">
              {guide.spec.map(({ label, value }) => (
                <div
                  key={label}
                  className="border-line flex gap-4 border-b py-3"
                >
                  <dt className="text-ui text-fg-muted w-26 shrink-0 font-medium">
                    {label}
                  </dt>
                  <dd className="text-ui text-fg min-w-0 font-mono">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-7 flex flex-wrap gap-2.5">
              <Button asChild size="lg">
                <Link href={`/editor?work=${work.slug}`}>
                  <ArrowUpRight aria-hidden="true" />
                  Open in editor
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href={download.href} download={download.name}>
                  <ArrowDownToLine aria-hidden="true" />
                  Download {download.format}
                </a>
              </Button>
            </div>

            <p className="text-ui text-fg-subtle mt-5">
              {guide.fullTitle && <>“{guide.fullTitle}”. </>}
              Source:{" "}
              <a
                href={guide.source.href}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "text-fg-muted hover:text-fg rounded-sm underline underline-offset-3 transition-colors",
                  focusRing,
                )}
              >
                {guide.source.name}
                <span aria-hidden="true"> ↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </p>
          </div>
        </article>

        <section
          aria-labelledby="more-heading"
          className="px-page pb-20 lg:pb-28"
        >
          <div className="border-line flex items-baseline justify-between gap-4 border-t pt-8">
            <h2 id="more-heading" className="font-display text-heading">
              More from the gallery
            </h2>
            <Link
              href="/gallery"
              className={cn(
                "text-cta text-fg-muted hover:text-fg rounded-sm font-medium whitespace-nowrap transition-colors",
                focusRing,
              )}
            >
              All {count} works<span aria-hidden="true"> →</span>
            </Link>
          </div>
          <ul className="grid-works mt-8">
            {more.map((work) => (
              <li key={work.slug} className="min-w-0">
                <WorkCard work={work} heading="h3" />
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
