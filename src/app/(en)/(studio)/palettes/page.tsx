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
import { faqStructuredData, type FaqEntry } from "@/lib/faq";
import { figureSettings, OWN_FIGURES, PALETTE_FIGURES } from "@/lib/figures";
import { fitTitle } from "@/lib/fit-title";
import { paletteDescription } from "@/lib/palette-descriptions";
import { paletteGroupId, paletteHref } from "@/lib/palette-guides";
import {
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  PALETTE_PRESETS,
  type PaletteGroup,
} from "@/lib/palettes";
import { breadcrumbStructuredData, pageMetadata } from "@/lib/site";
import { absoluteUrl, siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { getWorkGuide } from "@/lib/work-guides";

const description = `${PALETTE_PRESETS.length} color palettes with their hex codes, and any image dithered to them: Game Boy, NES, PICO-8, CGA, ZX Spectrum, Commodore 64, riso, cyanotype or your own.`;

export const metadata: Metadata = pageMetadata({
  locale: "en",
  title: "Retro Color Palettes: Game Boy, NES, PICO-8",
  description,
  path: "/palettes",
});

/** The page's sections. Their anchors, #group-<id>, are public. */
const SECTIONS: { group: PaletteGroup; name: string; description: string }[] = [
  {
    group: "Consoles & computers",
    name: "Consoles and computers",
    description:
      "The colors of the machines pixel art comes from, with hex codes from the best-known reference for each.",
  },
  {
    group: "Print & photo",
    name: "Print and photo",
    description:
      "Inks, papers and darkroom tones. They run from dark to light, so they follow the light of a picture and leave out its colors.",
  },
  {
    group: "Dynamic",
    name: "Your own colors",
    description: `From ${MIN_PALETTE_COLORS} to ${MAX_PALETTE_COLORS} colors, taken from your image or picked by you.`,
  },
];

/** The palettes with no fixed colors: they open in the editor. */
const OWN = [
  {
    id: "extracted",
    name: "From image",
    figure: OWN_FIGURES.extracted,
    colors: FIGURE_PALETTES.extracted,
    text: "The editor finds the colors that stand for the whole picture. Eight of them here, out of a photo of a hot-air balloon.",
  },
  {
    id: "custom",
    name: "Custom",
    figure: OWN_FIGURES.custom,
    colors: figureSettings(OWN_FIGURES.custom).color.custom,
    text: "Pick them one by one, paste hex codes, or open a palette from Lospec or from your own software.",
  },
];

const countOf = (group: PaletteGroup) =>
  group === "Dynamic"
    ? OWN.length
    : PALETTE_PRESETS.filter((palette) => palette.group === group).length;

const FAQ: FaqEntry[] = [
  {
    question: "How do I apply a palette to an image?",
    answer: [
      "Open the image in the editor, choose Palette under Color and pick one from the list. A still image shows each palette as you move down the list, before you choose. Any of the ",
      { text: "dithering algorithms", href: "/algorithms" },
      " works with any palette.",
    ],
  },
  {
    question:
      "What is the difference between matching by color and by brightness?",
    answer: [
      "By color, each part of the image takes the palette color that looks closest. By brightness, the palette is sorted from dark to light and laid over the tones of the image, whatever colors it had: that is how four greens can draw a sunset. Every palette starts on the one that suits it, and Match by changes it.",
    ],
  },
  {
    question: "Can I use a palette from Lospec?",
    answer: [
      "Yes. Pick Custom, then Import, and paste its hex codes or open its file: HEX, GPL, PAL or Paint.NET TXT. The colors are saved in your browser, and a share link carries them too.",
    ],
  },
  {
    question: "Can I take the colors out of a photo?",
    answer: [
      `Yes. Pick From image and choose how many, from ${MIN_PALETTE_COLORS} to ${MAX_PALETTE_COLORS}. Edit colors then turns them into a Custom palette, where you can change each one.`,
    ],
  },
];

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Color palettes | ${siteConfig.name}`,
    url: absoluteUrl("/palettes"),
    description,
    inLanguage: "en",
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: PALETTE_PRESETS.length,
      itemListElement: PALETTE_PRESETS.map(({ id, name }, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(paletteHref(id)),
        name,
        description: paletteDescription(id),
        image: absoluteUrl(PALETTE_FIGURES[id].src),
      })),
    },
  },
  breadcrumbStructuredData("en", [{ name: "Palettes", path: "/palettes" }]),
  faqStructuredData(FAQ),
];

export default function PalettesPage() {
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
              {"Color palettes, from Game\u00a0Boy to riso"}
            </h1>
            <div className="flex flex-col items-start gap-6 lg:col-span-5">
              <p className="text-body text-fg-muted max-w-xl">
                {PALETTE_PRESETS.length} palettes, each with its hex codes and a
                picture dithered in nothing but them. Use one on an image of
                yours, or bring your own colors.
              </p>
              <OpenImage>Try them on your image</OpenImage>
            </div>
          </header>

          <SectionFilterBar
            label="Show palettes"
            options={SECTIONS.map(({ group, name }) => ({
              id: paletteGroupId(group),
              name,
              count: countOf(group),
              status: `Showing ${name.toLowerCase()}`,
            }))}
          />

          {SECTIONS.map(({ group, name, description }) => {
            const id = paletteGroupId(group);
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
                    style={fitTitle(SECTIONS.map(({ name }) => name))}
                    className="font-display text-heading lg:text-title-fit text-balance"
                  >
                    {name}
                  </h2>
                  <p className="text-fg-muted lg:text-cta max-w-md text-sm leading-relaxed">
                    {description}
                  </p>
                </div>
                <ul className="contents">
                  {own
                    ? OWN.map(({ id, name, figure, colors, text }) => (
                        <PaletteCell
                          locale="en"
                          key={id}
                          id={`palette-${id}`}
                          name={name}
                          note={`${colors.length} colors`}
                          href={`/editor?palette=${id}`}
                          picture={{
                            src: figure.src,
                            width: figure.width,
                            height: figure.height,
                            alt: `${getWorkGuide(figure.work).shows}, in ${colors.length} colors`,
                          }}
                          colors={colors}
                          heading="h3"
                          large
                        >
                          {text}
                        </PaletteCell>
                      ))
                    : PALETTE_PRESETS.filter(
                        (palette) => palette.group === group,
                      ).map(({ id, name, colors }) => (
                        <PaletteCell
                          locale="en"
                          key={id}
                          id={`palette-${id}`}
                          name={name}
                          note={`${colors.length} colors`}
                          href={hrefOf(id)}
                          picture={{
                            ...pictureOf(id),
                            alt: paletteAlt(id, "en"),
                          }}
                          colors={colors}
                          heading="h3"
                          large
                        >
                          {paletteDescription(id)}
                        </PaletteCell>
                      ))}
                </ul>
              </FilterSection>
            );
          })}
        </SectionFilter>

        <Questions locale="en" faq={FAQ} className="pb-24 lg:pb-36" />
      </main>
      <SiteFooter locale="en" />
    </>
  );
}

/** Its page, or the editor for the one that has none (this is its place). */
function hrefOf(id: string) {
  const href = paletteHref(id);
  return href.includes("#") ? `/editor?palette=${id}` : href;
}
