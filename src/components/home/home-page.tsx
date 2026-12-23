import { AlgorithmIndex } from "@/components/algorithm-index";
import { FaqList } from "@/components/faq-list";
import { EditorTour } from "@/components/home/editor-tour";
import { EffectsWall } from "@/components/home/effects-wall";
import { PrintSlab } from "@/components/home/print-slab";
import { Stage, type StageTexts } from "@/components/home/stage";
import { PaletteWall } from "@/components/palette-wall";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StructuredData } from "@/components/structured-data";
import { LANG, type Locale } from "@/i18n/locale";
import { homeTexts, panelTexts, shellTexts } from "@/i18n/pages";
import { algorithmIndex } from "@/lib/algorithm-index";
import { ALGORITHM_SWATCHES } from "@/lib/algorithms";
import { EDITOR_SHOTS } from "@/lib/editor-shot";
import { faqStructuredData } from "@/lib/faq";
import { getPalettePreset } from "@/lib/palettes";
import { websiteData } from "@/lib/site";
import { absoluteUrl, siteConfig } from "@/lib/site-config";
import { SPECIMEN_SIZE } from "@/lib/specimens";
import {
  STAGE_COLORS,
  STAGE_LOOKS,
  stageStart,
  type StageControl,
  type StageLookId,
} from "@/lib/stage";
import { stageLinks, type StageLinks } from "@/lib/stage-engine";

/** Each look of the stage in the editor, as it starts. */
const STAGE_LINKS = Object.fromEntries(
  STAGE_LOOKS.map((look) => [look.id, stageLinks(look, stageStart(look))]),
) as Record<StageLookId, StageLinks>;

const STAGE_PALETTES = Object.fromEntries(
  STAGE_LOOKS.flatMap(({ palettes = [] }) =>
    palettes.map((id) => [id, getPalettePreset(id)?.colors ?? STAGE_COLORS]),
  ),
);

/** The stage's words, with its controls named as the editor names them. */
function stageTexts(locale: Locale): StageTexts {
  const { stage, resetSlider } = homeTexts(locale);
  const panel = panelTexts(locale);
  const names: Record<StageControl, string> = {
    misregister: panel.misregistration,
    contrast: panel.filters.contrast,
    size: panel.screenSize,
    angle: panel.screenAngle,
    displace: panel.displacement,
    wave: panel.wave,
    characters: panel.characterSize,
    output: panel.outputSize,
  };
  return {
    ...stage,
    controls: Object.fromEntries(
      Object.entries(names).map(([key, label]) => [
        key,
        { label, reset: resetSlider(label) },
      ]),
    ) as StageTexts["controls"],
    yourText: panel.yourText,
    palette: panel.palette,
  };
}

function structuredData(locale: Locale) {
  const { description } = shellTexts(locale);
  const { features, browser, faq } = homeTexts(locale);
  const { url } = websiteData(locale);
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: siteConfig.name,
      url,
      description,
      inLanguage: LANG[locale],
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
      url,
      description,
      applicationCategory: "MultimediaApplication",
      browserRequirements: browser,
      operatingSystem: "Web",
      isAccessibleForFree: true,
      image: absoluteUrl(EDITOR_SHOTS[locale].desktop.src2x),
      screenshot: absoluteUrl(EDITOR_SHOTS[locale].desktop.src),
      featureList: features,
      creator: {
        "@type": "Person",
        name: siteConfig.creator,
        url: siteConfig.links.github,
      },
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    faqStructuredData(faq),
  ];
}

export function HomePage({ locale }: { locale: Locale }) {
  const t = homeTexts(locale);
  return (
    <div className="relative min-h-svh overflow-x-clip">
      <StructuredData data={structuredData(locale)} />
      <SiteHeader locale={locale} />

      <main id="main-content" tabIndex={-1} className="focus:outline-hidden">
        <Stage
          texts={stageTexts(locale)}
          links={STAGE_LINKS}
          colors={STAGE_PALETTES}
        >
          <p className="text-body text-fg-muted max-w-xl">{t.intro}</p>
        </Stage>

        <section
          aria-labelledby="effects-title"
          className="px-page pt-20 lg:pt-28"
        >
          <h2 id="effects-title" className="font-display text-title">
            {t.effects.title}
          </h2>
          <p className="text-body text-fg-muted mt-4 mb-10 max-w-xl lg:mb-12">
            {t.effects.text}{" "}
            <span className="pointer-coarse:hidden">{t.effects.point}</span>
          </p>
          <EffectsWall locale={locale} />
        </section>

        <section
          aria-labelledby="editor-title"
          className="px-page pt-24 lg:pt-36"
        >
          <h2
            id="editor-title"
            className="font-display text-title mb-10 max-w-4xl text-balance lg:mb-12"
          >
            {t.editor.title}
          </h2>
          <EditorTour locale={locale} />
        </section>

        <section aria-labelledby="palettes-title" className="pt-24 lg:pt-36">
          <h2
            id="palettes-title"
            className="px-page font-display text-title mb-10 text-balance lg:mb-12"
          >
            {t.palettes.title}
          </h2>
          <PaletteWall locale={locale} />
          <div className="px-page text-body text-fg-muted mt-8 grid gap-x-6 gap-y-4 lg:mt-12 lg:grid-cols-12">
            <p className="max-w-xl lg:col-span-6">{t.palettes.presets}</p>
            <p className="max-w-xl lg:col-span-6">{t.palettes.own}</p>
          </div>
        </section>

        <div className="pt-24 lg:pt-36">
          <PrintSlab locale={locale} />
        </div>

        <section
          aria-labelledby="algorithms-title"
          className="px-page pt-20 lg:pt-28"
        >
          <AlgorithmIndex
            families={algorithmIndex(locale)}
            size={SPECIMEN_SIZE}
            swatches={ALGORITHM_SWATCHES}
            open={t.algorithms.open}
          >
            <div>
              <h2 id="algorithms-title" className="font-display text-title">
                {t.algorithms.title}
              </h2>
              <p className="text-body text-fg-muted mt-4 max-w-xl">
                {t.algorithms.text}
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
            {shellTexts(locale).questions}
          </h2>
          <FaqList
            locale={locale}
            faq={t.faq}
            className="max-w-none lg:col-span-8"
          />
        </section>
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
