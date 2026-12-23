import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { StripWork } from "@/components/hang";
import { LocaleLink } from "@/components/locale-link";
import { OpenImage, PageDrop } from "@/components/open-image";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { RecipePanel } from "@/components/recipe-panel";
import { SiteFooter } from "@/components/site-footer";
import { Strip } from "@/components/strip";
import { StructuredData } from "@/components/structured-data";
import { Button, buttonVariants } from "@/components/ui/button";
import { textLink } from "@/components/ui/link-styles";
import { WorkViewer } from "@/components/work-viewer";
import type { Locale } from "@/i18n/locale";
import { galleryTexts, shellTexts } from "@/i18n/pages";
import { localePath } from "@/i18n/paths";
import { getEffectGuide } from "@/lib/effect-guides";
import { effectHref, effectName, type EffectId } from "@/lib/effects";
import { HUNG_WORKS, onFloor } from "@/lib/gallery-wall";
import { lookHref } from "@/lib/look-link";
import { breadcrumbStructuredData, pageMetadata } from "@/lib/site";
import { absoluteUrl } from "@/lib/site-config";
import {
  getWorkGuide,
  isMadeHere,
  workAlt,
  workTitle,
  type WorkGuide,
} from "@/lib/work-guides";
import {
  isAnimated,
  isTransparent,
  workCard,
  workDownload,
  workOriginal,
  workResult,
  workScale,
  workSettings,
  worksWith,
  type Work,
} from "@/lib/works";

export function workMetadata(work: Work, locale: Locale): Metadata {
  const t = galleryTexts(locale);
  return pageMetadata({
    locale,
    title: t.title(workTitle(work, locale), effectName(work.effect, locale)),
    description: t.description(workAlt(work, locale)),
    path: `/gallery/${work.slug}`,
  });
}

const LICENSES: Record<NonNullable<WorkGuide["license"]>, string> = {
  CC0: "https://creativecommons.org/publicdomain/zero/1.0/",
  "Public domain": "https://creativecommons.org/publicdomain/mark/1.0/",
};

export function WorkPage({ work, locale }: { work: Work; locale: Locale }) {
  const t = galleryTexts(locale);
  const guide = getWorkGuide(work.slug, locale);
  const title = workTitle(work, locale);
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
      name: title,
      description: `${workAlt(work, locale)}.`,
      url: absoluteUrl(localePath(locale, path)),
      contentUrl: absoluteUrl(result.src),
      thumbnailUrl: absoluteUrl(workCard(work).src),
      encodingFormat: isAnimated(work) ? "image/gif" : "image/png",
      creditText: isMadeHere(work) ? guide.by : t.credit(guide.by),
      ...(guide.sources.length > 0 && {
        isBasedOn: guide.sources.map(({ site, name, href }) => ({
          "@type": "CreativeWork",
          name: t.sources[site](name),
          url: href,
          ...(guide.license && { license: LICENSES[guide.license] }),
        })),
      }),
      isPartOf: {
        "@type": "CollectionPage",
        name: t.index.name,
        url: absoluteUrl(localePath(locale, "/gallery")),
      },
    },
    breadcrumbStructuredData(locale, [
      { name: t.index.name, path: "/gallery" },
      { name: title, path },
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
              alt={workAlt(work, locale)}
              originalAlt={t.before(guide.shows)}
            />
          </div>

          <div className="border-line flex flex-col gap-7 px-(--gutter) pt-6 pb-14 lg:w-108 lg:shrink-0 lg:border-l lg:px-8 lg:pb-16">
            <div className="flex items-center justify-between gap-4">
              <PageBreadcrumb
                locale={locale}
                trail={[{ label: t.index.name, href: "/gallery" }]}
                page={title}
              />
              <nav aria-label={t.works} className="flex shrink-0 gap-1.5">
                <LocaleLink
                  locale={locale}
                  href={`/gallery/${previous.slug}`}
                  aria-label={t.previous(workTitle(previous, locale))}
                  className={buttonVariants({ variant: "quiet", size: "icon" })}
                >
                  <ChevronLeft aria-hidden="true" />
                </LocaleLink>
                <LocaleLink
                  locale={locale}
                  href={`/gallery/${next.slug}`}
                  aria-label={t.next(workTitle(next, locale))}
                  className={buttonVariants({ variant: "quiet", size: "icon" })}
                >
                  <ChevronRight aria-hidden="true" />
                </LocaleLink>
              </nav>
            </div>

            <div>
              <h1
                id="work-title"
                tabIndex={-1}
                className="font-display text-title text-balance focus:outline-hidden"
              >
                {title}
              </h1>
              <p className="text-fg-muted mt-2">{guide.by}</p>
              <p className="mt-5 leading-relaxed">{guide.blurb}</p>
            </div>

            <RecipePanel locale={locale} settings={settings} size={result} />

            <div className="flex flex-wrap gap-2.5">
              <Button asChild>
                <LocaleLink locale={locale} href={`/editor?work=${work.slug}`}>
                  {t.open}
                </LocaleLink>
              </Button>
              <OpenImage
                href={lookHref(settings, result)}
                variant="outline"
                size="default"
              >
                {isAnimated(work) ? t.useOnGif : t.useOnImage}
              </OpenImage>
              <Button asChild variant="quiet">
                <a href={download.href} download={download.name}>
                  {t.download(download.format)}
                </a>
              </Button>
            </div>

            <Credits guide={guide} effect={work.effect} locale={locale} />
          </div>
        </article>

        <div className="py-20 lg:py-32">
          <Strip
            id="more-title"
            title={getEffectGuide(work.effect, locale).worksTitle}
          >
            {more.map((other) => (
              <StripWork key={other.slug} locale={locale} work={other} />
            ))}
          </Strip>
        </div>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}

/** Where the picture comes from, and the page of the effect on it. */
function Credits({
  guide,
  effect,
  locale,
}: {
  guide: WorkGuide;
  effect: EffectId;
  locale: Locale;
}) {
  const t = galleryTexts(locale);
  const { sources, license, fullTitle } = guide;
  return (
    <div className="text-fg-muted flex flex-col gap-2 text-sm leading-relaxed">
      <p>
        {t.how}{" "}
        <LocaleLink
          locale={locale}
          href={effectHref(effect)}
          className={textLink}
        >
          {effectName(effect, locale)}
        </LocaleLink>
        .
      </p>
      {sources.length > 0 && (
        <p>
          {fullTitle ? t.from(fullTitle) : t.source}{" "}
          {sources.map(({ site, name, href }, n) => (
            <span key={href}>
              {n > 0 && (n === sources.length - 1 ? ` ${t.and} ` : ", ")}
              <Outside href={href} locale={locale}>
                {t.sources[site](name)}
              </Outside>
            </span>
          ))}
          {license && (
            <>
              ,{" "}
              <Outside href={LICENSES[license]} locale={locale}>
                {t.licenses[license]}
              </Outside>
            </>
          )}
          .
        </p>
      )}
    </div>
  );
}

/** A link to another site, which opens beside this one. */
function Outside({
  href,
  locale,
  children,
}: {
  href: string;
  locale: Locale;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={textLink}
    >
      {children}
      <span className="sr-only"> {shellTexts(locale).newTab}</span>
    </a>
  );
}
