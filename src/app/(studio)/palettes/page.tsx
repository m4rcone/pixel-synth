import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { LibrarySectionHead } from "@/components/library-section-head";
import { PaletteCard } from "@/components/palette-card";
import {
  FilterSection,
  SectionFilter,
  SectionFilterBar,
} from "@/components/section-filter";
import { SiteFooter } from "@/components/site-footer";
import { StructuredData } from "@/components/structured-data";
import { Button } from "@/components/ui/button";
import extractedColors from "@/data/sample-extracted-palette.json";
import { getAlgorithm } from "@/lib/algorithms";
import { PIXEL_ART_LINK } from "@/lib/editor/pixel-art";
import { paletteDescription } from "@/lib/palette-descriptions";
import {
  guideForPalette,
  paletteGroupId,
  paletteHref,
} from "@/lib/palette-guides";
import {
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  PALETTE_PRESETS,
  type PaletteGroup,
  type PaletteMatch,
  type PalettePreset,
} from "@/lib/palettes";
import {
  EXTRACTED_PREVIEW_COLORS,
  PALETTE_PREVIEW_ALGORITHM,
  palettePreview,
  PIXEL_ART_PREVIEW,
} from "@/lib/samples";
import {
  absoluteUrl,
  breadcrumbStructuredData,
  pageMetadata,
  siteConfig,
} from "@/lib/site";

const description = `Dither images to ${PALETTE_PRESETS.length} retro color palettes, with every hex value: Game Boy, NES, PICO-8, CGA, ZX Spectrum, Commodore 64, Riso, cyanotype or your own colors.`;

export const metadata: Metadata = pageMetadata({
  title: "Retro Color Palettes: Game Boy, NES, PICO-8",
  description,
  path: "/palettes",
});

/** The page's sections, as #group-<id>: public (the landing links to #group-dynamic). */
const SECTIONS: {
  id: string;
  name: string;
  groups: PaletteGroup[];
  description: string;
  status: string;
}[] = [
  {
    id: paletteGroupId("Consoles & computers"),
    name: "Consoles & computers",
    groups: ["Consoles & computers"],
    description:
      "The colors of the machines that defined pixel art: handhelds, home computers and game consoles, with hex values from each system’s reference.",
    status: "Showing the palettes of consoles and computers",
  },
  {
    id: paletteGroupId("Print & photo"),
    name: "Print & photo",
    groups: ["Print & photo"],
    description:
      "Inks and darkroom processes, from yellowed newsprint to cyanotype blue and Riso fluorescents. They follow a tone ramp, so they match by brightness.",
    status: "Showing the print and photo palettes",
  },
  {
    id: paletteGroupId("Dynamic"),
    name: "PixelSynth & your own",
    groups: ["PixelSynth", "Dynamic"],
    description:
      "PixelSynth’s own colors, a palette pulled from your image, or one you bring from Lospec.",
    status: "Showing PixelSynth’s palette and your own",
  },
];

const MATCH_LABEL: Record<PaletteMatch, string> = {
  color: "by color",
  brightness: "by brightness",
};

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Retro Color Palettes | ${siteConfig.name}`,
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
      itemListElement: PALETTE_PRESETS.map((palette, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(paletteHref(palette.id)),
        name: palette.name,
        description: paletteDescription(palette.id),
        image: absoluteUrl(palettePreview(palette.id)),
      })),
    },
  },
  breadcrumbStructuredData([{ name: "Palettes", path: "/palettes" }]),
];

export default function PalettesPage() {
  const algorithm = getAlgorithm(PALETTE_PREVIEW_ALGORITHM)!;
  const presets = (section: (typeof SECTIONS)[number]) =>
    PALETTE_PRESETS.filter((preset) => section.groups.includes(preset.group));
  // The two dynamic palettes close the last section.
  const count = (section: (typeof SECTIONS)[number]) =>
    presets(section).length + (section.groups.includes("Dynamic") ? 2 : 0);

  return (
    <>
      <StructuredData data={structuredData} />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative focus:outline-hidden"
      >
        <SectionFilter>
          <header className="px-page flex flex-col gap-6 pt-14 pb-12 md:pt-20 lg:pb-16">
            <p className="text-eyebrow text-fg-muted">
              Library · {PALETTE_PRESETS.length} palettes
            </p>
            <h1
              tabIndex={-1}
              className="font-display text-display focus:outline-hidden"
            >
              Color palettes.
            </h1>
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <p className="text-body text-fg-muted max-w-xl">
                Dither straight to a fixed set of colors. Every preview is the
                same sample image, rendered by the editor’s own engine with{" "}
                {algorithm.name}: a synthwave sunset with a long sky gradient, a
                striped sun and a neon grid.
              </p>
              <p className="text-readout text-fg-muted">
                Same sample · {algorithm.shortName} · shown 1:1
              </p>
            </div>
          </header>

          <SectionFilterBar
            label="Show palettes"
            options={SECTIONS.map((section) => ({
              id: section.id,
              name: section.name,
              count: count(section),
              status: section.status,
            }))}
            note="Matched by color or by brightness"
          />

          <div className="px-page flex flex-col gap-20 pt-16 pb-20 lg:gap-28 lg:pt-20 lg:pb-28">
            {SECTIONS.map((section, index) => (
              <FilterSection
                key={section.id}
                id={`group-${section.id}`}
                value={section.id}
                className="flex scroll-mt-24 flex-col gap-8 lg:gap-10"
              >
                <LibrarySectionHead
                  id={`group-${section.id}-heading`}
                  number={index + 1}
                  name={section.name}
                  count={count(section)}
                  noun="palettes"
                >
                  {section.description}
                </LibrarySectionHead>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4 lg:gap-y-14">
                  {presets(section).map((preset, position) => (
                    <li key={preset.id}>
                      <PresetCard
                        preset={preset}
                        preload={index === 0 && position < 4}
                      />
                    </li>
                  ))}
                  {section.groups.includes("Dynamic") && (
                    <>
                      <li>
                        <PaletteCard
                          id="extracted"
                          name="From image"
                          href="/editor?palette=extracted"
                          opensEditor
                          meta={`${MIN_PALETTE_COLORS}–${MAX_PALETTE_COLORS} · from your image`}
                          description={`Picks the colors that matter most in your image. The preview uses the ${EXTRACTED_PREVIEW_COLORS} found in the sample.`}
                          colors={extractedColors}
                          preview={{
                            src: palettePreview("extracted"),
                            alt: `The sample image dithered with the ${EXTRACTED_PREVIEW_COLORS} colors extracted from it`,
                          }}
                        />
                      </li>
                      <li>
                        <PaletteCard
                          id="custom"
                          name="Custom"
                          href="/editor?palette=custom"
                          opensEditor
                          meta={`${MIN_PALETTE_COLORS}–${MAX_PALETTE_COLORS} · yours`}
                          description="Build one with the color picker, or bring a palette from Lospec or your own art. It stays in your browser."
                        >
                          <div className="border-line-strong flex size-full flex-col items-center justify-center gap-3 border border-dashed p-4 text-center">
                            <Plus aria-hidden="true" className="size-5" />
                            <p className="text-readout text-fg-muted max-w-56 max-sm:hidden">
                              Paste hex codes, or open a .hex, .gpl, .pal or
                              .txt file
                            </p>
                          </div>
                        </PaletteCard>
                      </li>
                    </>
                  )}
                </ul>
              </FilterSection>
            ))}
          </div>

          <section
            aria-labelledby="pixel-art-heading"
            className="bg-well px-page py-20 lg:py-28"
          >
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
              <figure className="flex min-w-0 flex-col gap-3 lg:col-span-7">
                {/* The largest whole scale that fits, up to 4×. */}
                <div
                  className="@container"
                  style={
                    {
                      "--crisp-width": `${PIXEL_ART_PREVIEW.width}px`,
                      "--crisp-max": `${PIXEL_ART_PREVIEW.width * 4}px`,
                    } as CSSProperties
                  }
                >
                  <Image
                    src={PIXEL_ART_PREVIEW.src}
                    alt={`The sample image at ${PIXEL_ART_PREVIEW.width} by ${PIXEL_ART_PREVIEW.height} pixels, PICO-8 palette, 2×2 Bayer pattern`}
                    width={PIXEL_ART_PREVIEW.width}
                    height={PIXEL_ART_PREVIEW.height}
                    unoptimized
                    className="crisp-contain"
                  />
                </div>
                <figcaption className="text-readout text-fg-muted">
                  {PIXEL_ART_PREVIEW.width} × {PIXEL_ART_PREVIEW.height} px ·
                  PICO-8 · Bayer 2×2 · enlarged in whole pixels
                </figcaption>
              </figure>
              <div className="flex flex-col items-start gap-5 lg:col-span-4 lg:col-start-9">
                <p className="text-eyebrow text-fg-muted">Preset</p>
                <h2
                  id="pixel-art-heading"
                  className="font-display text-title text-balance"
                >
                  Pixel art in one click.
                </h2>
                <p className="text-body text-fg-muted">
                  The editor’s{" "}
                  <strong className="text-fg font-medium">
                    Pixel art preset
                  </strong>{" "}
                  shrinks any image to about 128 × 96 pixels’ worth of detail,
                  whatever its shape, and applies PICO-8 with a 2×2 Bayer
                  pattern. Save it at ×4 or ×8 and every pixel stays a crisp
                  block.
                </p>
                <Button asChild size="lg" className="mt-2">
                  <Link href={PIXEL_ART_LINK}>Try the pixel art preset</Link>
                </Button>
              </div>
            </div>
          </section>
        </SectionFilter>
      </main>
      <SiteFooter from="bg-mat" />
    </>
  );
}

function PresetCard({
  preset,
  preload,
}: {
  preset: PalettePreset;
  preload: boolean;
}) {
  // Palettes without a page of their own open the editor.
  const guide = guideForPalette(preset.id);
  return (
    <PaletteCard
      id={preset.id}
      name={preset.name}
      href={guide ? `/palettes/${guide.slug}` : `/editor?palette=${preset.id}`}
      opensEditor={!guide}
      meta={`${preset.colors.length} · ${MATCH_LABEL[preset.match]}`}
      description={paletteDescription(preset.id)}
      colors={preset.colors}
      preview={{
        src: palettePreview(preset.id),
        alt: `The sample image dithered with the ${preset.name} palette`,
      }}
      preload={preload}
    />
  );
}
