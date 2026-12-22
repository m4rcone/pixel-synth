import { AlgorithmIndex } from "@/components/algorithm-index";
import { FaqList } from "@/components/faq-list";
import { EditorTour } from "@/components/home/editor-tour";
import { EffectsWall } from "@/components/home/effects-wall";
import { PrintSlab } from "@/components/home/print-slab";
import { Stage } from "@/components/home/stage";
import { PaletteWall } from "@/components/palette-wall";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StructuredData } from "@/components/structured-data";
import { ALGORITHM_INDEX } from "@/lib/algorithm-index";
import { ALGORITHM_SWATCHES, ALGORITHMS } from "@/lib/algorithms";
import { EDITOR_SHOTS } from "@/lib/editor-shot";
import { faqStructuredData } from "@/lib/faq";
import { HOME_FAQ } from "@/lib/home-faq";
import {
  getPalettePreset,
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  PALETTE_PRESETS,
} from "@/lib/palettes";
import { absoluteUrl, siteConfig } from "@/lib/site";
import { SPECIMEN_SIZE } from "@/lib/specimens";
import { spellNumberCapital } from "@/lib/spell-number";
import {
  STAGE_COLORS,
  STAGE_LOOKS,
  stageStart,
  type StageLookId,
} from "@/lib/stage";
import { stageLinks, type StageLinks } from "@/lib/stage-engine";

/** Each look of the stage in the editor, as it starts. */
const STAGE_LINKS = Object.fromEntries(
  STAGE_LOOKS.map((look) => [look.id, stageLinks(look, stageStart(look))]),
) as Record<StageLookId, StageLinks>;

const STAGE_PALETTES = Object.fromEntries(
  STAGE_LOOKS.flatMap(({ palettes = [] }) =>
    palettes.map(({ id }) => [
      id,
      getPalettePreset(id)?.colors ?? STAGE_COLORS,
    ]),
  ),
);

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    inLanguage: "en",
    publisher: {
      "@type": "Person",
      name: siteConfig.creator,
      url: siteConfig.links.github,
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    applicationCategory: "MultimediaApplication",
    browserRequirements: "Requires a modern web browser",
    operatingSystem: "Web",
    isAccessibleForFree: true,
    image: absoluteUrl("/opengraph-image"),
    screenshot: absoluteUrl(EDITOR_SHOTS.desktop.src),
    featureList: [
      `${ALGORITHMS.length} dithering algorithms`,
      "Halftone screens in five dot shapes, with adjustable size and angle",
      "CMYK and RGB halftone",
      `${PALETTE_PRESETS.length} palettes, custom palettes and palettes taken from the image`,
      "ASCII art, saved as an image or as text",
      "Animated GIF dithering",
      "A file per ink for screen printing and risograph",
      "SVG export with vector halftone dots",
      "Print size in millimeters, centimeters or inches",
      "Images are processed on the device and never uploaded",
    ],
    creator: {
      "@type": "Person",
      name: siteConfig.creator,
      url: siteConfig.links.github,
    },
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  },
  faqStructuredData(HOME_FAQ),
];

export default function HomePage() {
  return (
    <div className="relative min-h-svh overflow-x-clip">
      <StructuredData data={structuredData} />
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="focus:outline-hidden">
        <Stage links={STAGE_LINKS} colors={STAGE_PALETTES}>
          <p className="text-body text-fg-muted max-w-xl">
            PixelSynth is a free dithering editor that runs in your browser.
            Bring a photo or a GIF, choose how it gets drawn, and save it for a
            screen or a press. The image never leaves your device.
          </p>
        </Stage>

        <section
          aria-labelledby="effects-title"
          className="px-page pt-20 lg:pt-28"
        >
          <h2 id="effects-title" className="font-display text-title">
            Start from an effect
          </h2>
          <p className="text-body text-fg-muted mt-4 mb-10 max-w-xl lg:mb-12">
            Each has a page on how to make it, with the controls behind it.{" "}
            <span className="pointer-coarse:hidden">
              Point at a still picture to see what it was made from.
            </span>
          </p>
          <EffectsWall />
        </section>

        <section
          aria-labelledby="editor-title"
          className="px-page pt-24 lg:pt-36"
        >
          <h2
            id="editor-title"
            className="font-display text-title mb-10 max-w-4xl text-balance lg:mb-12"
          >
            This is the editor
          </h2>
          <EditorTour />
        </section>

        <section aria-labelledby="palettes-title" className="pt-24 lg:pt-36">
          <h2
            id="palettes-title"
            className="px-page font-display text-title mb-10 text-balance lg:mb-12"
          >
            {spellNumberCapital(PALETTE_PRESETS.length)} palettes, or any colors
            you like
          </h2>
          <PaletteWall />
          <div className="px-page text-body text-fg-muted mt-8 grid gap-x-6 gap-y-4 lg:mt-12 lg:grid-cols-12">
            <p className="max-w-xl lg:col-span-6">
              The colors of consoles, home computers and print processes, with
              pages on where they come from and their hex codes to copy.
            </p>
            <p className="max-w-xl lg:col-span-6">
              The editor also takes {MIN_PALETTE_COLORS} to {MAX_PALETTE_COLORS}{" "}
              colors from your image, from a list of hex codes, or from a
              palette file downloaded from Lospec.
            </p>
          </div>
        </section>

        <div className="pt-24 lg:pt-36">
          <PrintSlab />
        </div>

        <section
          aria-labelledby="algorithms-title"
          className="px-page pt-20 lg:pt-28"
        >
          <AlgorithmIndex
            families={ALGORITHM_INDEX}
            size={SPECIMEN_SIZE}
            swatches={ALGORITHM_SWATCHES}
          >
            <div>
              <h2 id="algorithms-title" className="font-display text-title">
                {ALGORITHMS.length} algorithms, one face
              </h2>
              <p className="text-body text-fg-muted mt-4 max-w-xl">
                Dithering decides which pixels get ink, and every algorithm
                decides differently. Each has a page that shows how it works.
              </p>
            </div>
          </AlgorithmIndex>
        </section>

        <section
          aria-labelledby="questions-title"
          className="px-page grid gap-x-6 gap-y-8 py-24 lg:grid-cols-12 lg:py-36"
        >
          <h2
            id="questions-title"
            className="font-display text-title lg:col-span-4"
          >
            Questions
          </h2>
          <FaqList faq={HOME_FAQ} className="max-w-none lg:col-span-8" />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
