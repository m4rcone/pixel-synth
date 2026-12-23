import type { Metadata } from "next";
import { CrispPicture } from "@/components/crisp-picture";
import { LocaleLink } from "@/components/locale-link";
import { Loop } from "@/components/loop";
import { PageDrop } from "@/components/open-image";
import { SiteFooter } from "@/components/site-footer";
import { StructuredData } from "@/components/structured-data";
import { focusRing } from "@/components/ui/link-styles";
import { LANG, type Locale } from "@/i18n/locale";
import { effectTexts } from "@/i18n/pages";
import { localePath } from "@/i18n/paths";
import { getEffectGuide } from "@/lib/effect-guides";
import { effectHref, effectName, EFFECTS, type EffectId } from "@/lib/effects";
import {
  EFFECT_FIGURES,
  figureSettings,
  figureWork,
  type EffectFigureId,
} from "@/lib/figures";
import { recipeCaption } from "@/lib/recipe";
import {
  breadcrumbStructuredData,
  pageMetadata,
  websiteData,
} from "@/lib/site";
import { absoluteUrl, siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { workAlt, workShows } from "@/lib/work-guides";
import { getWork, workResult } from "@/lib/works";

export function effectsMetadata(locale: Locale): Metadata {
  const { title, description } = effectTexts(locale).index;
  return pageMetadata({ locale, title, description, path: "/effects" });
}

function structuredData(locale: Locale) {
  const { name, description } = effectTexts(locale).index;
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${name} | ${siteConfig.name}`,
      url: absoluteUrl(localePath(locale, "/effects")),
      description,
      inLanguage: LANG[locale],
      isPartOf: websiteData(locale),
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: EFFECTS.length,
        itemListElement: EFFECTS.map(({ id }, index) => {
          const guide = getEffectGuide(id, locale);
          return {
            "@type": "ListItem",
            position: index + 1,
            url: absoluteUrl(localePath(locale, effectHref(id))),
            name: effectName(id, locale),
            description: guide.description,
            image: absoluteUrl(workResult(getWork(guide.cover.work)!).still),
          };
        }),
      },
    },
    breadcrumbStructuredData(locale, [{ name, path: "/effects" }]),
  ];
}

/** The GIFs beside the last effect, which has no still figures. */
const GIFS = ["mercury", "turntable", "carousel"];

const cell = "aspect-4/5";

export function EffectsPage({ locale }: { locale: Locale }) {
  const t = effectTexts(locale).index;
  return (
    <>
      <StructuredData data={structuredData(locale)} />
      <PageDrop />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative focus:outline-hidden"
      >
        <header className="mx-auto flex max-w-400 flex-col gap-6 px-(--gutter) pt-12 pb-12 md:pt-16 lg:pt-20 lg:pb-16">
          <h1
            tabIndex={-1}
            className="font-display text-display max-w-4xl text-balance focus:outline-hidden"
          >
            {t.heading}
          </h1>
          <p className="text-body text-fg-muted max-w-xl">{t.text}</p>
        </header>
        <ul className="mx-auto max-w-400">
          {EFFECTS.map(({ id }, index) => (
            <li
              key={id}
              className="group relative grid grid-cols-2 md:grid-cols-4"
            >
              <div
                className={cn(
                  cell,
                  "border-line flex flex-col gap-2 border-t p-4 md:pl-(--gutter) lg:gap-3 lg:pt-8",
                )}
              >
                <h2 className="font-display text-heading xl:text-title text-balance">
                  <LocaleLink
                    locale={locale}
                    href={effectHref(id)}
                    className={cn(
                      "group-hover:underline group-hover:underline-offset-4 after:absolute after:inset-0 after:z-1 xl:group-hover:underline-offset-8",
                      focusRing,
                    )}
                  >
                    {effectName(id, locale)}
                  </LocaleLink>
                </h2>
                <p className="text-fg-muted lg:text-cta text-sm leading-relaxed">
                  {getEffectGuide(id, locale).line}
                </p>
              </div>
              <Looks effect={id} locale={locale} eager={index === 0} />
            </li>
          ))}
        </ul>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}

/** Three pictures made with an effect: its page's own. */
function Looks({
  effect,
  locale,
  eager,
}: {
  effect: EffectId;
  locale: Locale;
  eager: boolean;
}) {
  const { recipes } = getEffectGuide(effect, locale);
  if (recipes.length === 0) {
    return GIFS.map((slug) => {
      const work = getWork(slug)!;
      const { src, still, width, height } = workResult(work);
      return (
        <Loop
          key={slug}
          src={src}
          still={still}
          width={width}
          height={height}
          alt={workAlt(work, locale)}
          className={cell}
        />
      );
    });
  }
  return recipes.map(({ figure }) => (
    <Look key={figure} id={figure} locale={locale} eager={eager} />
  ));
}

function Look({
  id,
  locale,
  eager,
}: {
  id: EffectFigureId;
  locale: Locale;
  eager: boolean;
}) {
  const figure = EFFECT_FIGURES[id];
  const shows = workShows(figureWork(figure).slug, locale);
  return (
    <CrispPicture
      src={figure.src}
      width={figure.width}
      height={figure.height}
      alt={`${shows}: ${recipeCaption(figureSettings(figure), locale)}`}
      fine
      eager={eager}
      className={cell}
    />
  );
}
