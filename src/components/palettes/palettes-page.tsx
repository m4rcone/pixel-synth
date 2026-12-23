import type { Metadata } from "next";
import { OpenImage, PageDrop } from "@/components/open-image";
import { Questions } from "@/components/page-section";
import { PaletteCell, paletteAlt, pictureOf } from "@/components/palette-wall";
import {
  FilterSection,
  SectionFilter,
  SectionFilterBar,
} from "@/components/section-filter";
import { SiteFooter } from "@/components/site-footer";
import { StructuredData } from "@/components/structured-data";
import FIGURE_PALETTES from "@/data/figure-palettes.json";
import { LANG, type Locale } from "@/i18n/locale";
import { paletteTexts, panelTexts, shellTexts } from "@/i18n/pages";
import { localePath } from "@/i18n/paths";
import { faqStructuredData } from "@/lib/faq";
import { fitTitle } from "@/lib/fit-title";
import { figureSettings, OWN_FIGURES, PALETTE_FIGURES } from "@/lib/figures";
import { paletteDescription } from "@/lib/palette-descriptions";
import { paletteGroupId, paletteHref } from "@/lib/palette-guides";
import {
  PALETTE_GROUPS,
  PALETTE_PRESETS,
  type PaletteGroup,
} from "@/lib/palettes";
import {
  breadcrumbStructuredData,
  pageMetadata,
  websiteData,
} from "@/lib/site";
import { absoluteUrl, siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { workShows } from "@/lib/work-guides";

export function palettesMetadata(locale: Locale): Metadata {
  const { title, description } = paletteTexts(locale).index;
  return pageMetadata({ locale, title, description, path: "/palettes" });
}

/** The palettes with no fixed colors: they open in the editor. */
const OWN = [
  {
    id: "extracted",
    figure: OWN_FIGURES.extracted,
    colors: FIGURE_PALETTES.extracted,
  },
  {
    id: "custom",
    figure: OWN_FIGURES.custom,
    colors: figureSettings(OWN_FIGURES.custom).color.custom,
  },
] as const;

const countOf = (group: PaletteGroup) =>
  group === "Dynamic"
    ? OWN.length
    : PALETTE_PRESETS.filter((palette) => palette.group === group).length;

function structuredData(locale: Locale) {
  const { index: t } = paletteTexts(locale);
  const { palettes } = panelTexts(locale);
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${t.collection} | ${siteConfig.name}`,
      url: absoluteUrl(localePath(locale, "/palettes")),
      description: t.description,
      inLanguage: LANG[locale],
      isPartOf: websiteData(locale),
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: PALETTE_PRESETS.length,
        itemListElement: PALETTE_PRESETS.map(({ id }, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: absoluteUrl(localePath(locale, paletteHref(id))),
          name: palettes[id],
          description: paletteDescription(id, locale),
          image: absoluteUrl(PALETTE_FIGURES[id].src),
        })),
      },
    },
    breadcrumbStructuredData(locale, [{ name: t.name, path: "/palettes" }]),
    faqStructuredData(t.faq),
  ];
}

export function PalettesPage({ locale }: { locale: Locale }) {
  const { index: t } = paletteTexts(locale);
  const { palettes } = panelTexts(locale);
  const { colors: countColors } = shellTexts(locale);
  const names = PALETTE_GROUPS.map((group) => t.groups[group].name);
  return (
    <>
      <StructuredData data={structuredData(locale)} />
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
              {t.heading}
            </h1>
            <div className="flex flex-col items-start gap-6 lg:col-span-5">
              <p className="text-body text-fg-muted max-w-xl">{t.text}</p>
              <OpenImage>{t.open}</OpenImage>
            </div>
          </header>

          <SectionFilterBar
            label={t.filter}
            all={t.all}
            options={PALETTE_GROUPS.map((group) => ({
              id: paletteGroupId(group),
              name: t.groups[group].name,
              count: countOf(group),
              status: t.showing(t.groups[group].name),
            }))}
          />

          {PALETTE_GROUPS.map((group) => {
            const id = paletteGroupId(group);
            const { name, text } = t.groups[group];
            const own = group === "Dynamic";
            return (
              <FilterSection
                key={id}
                id={`group-${id}`}
                value={id}
                className="mx-auto grid max-w-360 scroll-mt-(--header-height) grid-cols-2 lg:grid-cols-3"
              >
                <div
                  className={cn(
                    "@container flex flex-col gap-3 px-4 pt-6 pb-10 lg:gap-4 lg:pt-8 lg:pr-8 lg:pl-(--gutter)",
                    own && "max-lg:col-span-2",
                  )}
                >
                  <h2
                    id={`group-${id}-heading`}
                    style={fitTitle(names)}
                    className="font-display text-heading-fit lg:text-title-fit text-balance"
                  >
                    {name}
                  </h2>
                  <p className="text-fg-muted lg:text-cta max-w-md text-sm leading-relaxed">
                    {text}
                  </p>
                </div>
                <ul className="contents">
                  {own
                    ? OWN.map(({ id, figure, colors }) => (
                        <PaletteCell
                          key={id}
                          locale={locale}
                          id={`palette-${id}`}
                          name={palettes[id]}
                          note={countColors(colors.length)}
                          href={`/editor?palette=${id}`}
                          picture={{
                            src: figure.src,
                            width: figure.width,
                            height: figure.height,
                            alt: t.alt(
                              workShows(figure.work, locale),
                              colors.length,
                            ),
                          }}
                          colors={colors}
                          heading="h3"
                          large
                        >
                          {t.own[id]}
                        </PaletteCell>
                      ))
                    : PALETTE_PRESETS.filter(
                        (palette) => palette.group === group,
                      ).map(({ id, colors }) => (
                        <PaletteCell
                          key={id}
                          locale={locale}
                          id={`palette-${id}`}
                          name={palettes[id]}
                          note={countColors(colors.length)}
                          href={hrefOf(id)}
                          picture={{
                            ...pictureOf(id),
                            alt: paletteAlt(id, locale),
                          }}
                          colors={colors}
                          heading="h3"
                          large
                        >
                          {paletteDescription(id, locale)}
                        </PaletteCell>
                      ))}
                </ul>
              </FilterSection>
            );
          })}
        </SectionFilter>

        <Questions locale={locale} faq={t.faq} className="pb-24 lg:pb-36" />
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}

/** Its page, or the editor for the one that has none (this is its place). */
function hrefOf(id: string) {
  const href = paletteHref(id);
  return href.includes("#") ? `/editor?palette=${id}` : href;
}
