import type { Locale } from "@/i18n/locale";
import {
  algorithmTexts,
  effectTexts,
  galleryTexts,
  homeTexts,
  paletteTexts,
  privacyTexts,
  shellTexts,
} from "@/i18n/pages";
import { algorithmTexture } from "@/lib/algorithm-guides";
import type { Algorithm, AlgorithmId } from "@/lib/algorithms";
import { getEffectGuide } from "@/lib/effect-guides";
import { EFFECTS, type EffectId } from "@/lib/effects";
import { PALETTE_FIGURES, type PresetId } from "@/lib/figures";
import {
  CARD_SIZE,
  card,
  CardLogo,
  layOut,
  renderCard,
  type CardPicture,
} from "@/lib/og-card";
import { guidePresets, type PaletteGuide } from "@/lib/palette-guides";
import { recipeColors } from "@/lib/recipe";
import { specimen, SPECIMEN_SIZE } from "@/lib/specimens";
import { STAGE_LOOKS } from "@/lib/stage";
import { workCaption, workFocus, workTitle } from "@/lib/work-guides";
import { getWork, workResult, workSettings, type Work } from "@/lib/works";

/** The social card of every page, in its language. */

/** A gallery work, as a card shows it. */
function picture(slug: string): CardPicture {
  const { still, width, height } = workResult(getWork(slug)!);
  return { src: still, width, height, focus: workFocus(slug) };
}

/** The band of pictures across the top of the home's. */
const BAND = { width: CARD_SIZE.width, height: 384 };

/** The home's stage at a glance: one picture, each slice in another look. */
export async function homeCard(locale: Locale) {
  const width = BAND.width / STAGE_LOOKS.length;
  const src = await layOut(
    BAND,
    STAGE_LOOKS.map(({ id }, n) => {
      // The pixels are at a half of the others' size.
      const half = id === "pixels" ? 2 : 1;
      const scale = 2 * half;
      const picture = { width: 1280 / half, height: 288 / half };
      const view = width / scale;
      const left = (picture.width - BAND.width / scale) / 2 + n * view;
      return {
        src: `/stage/${id}.png`,
        ...picture,
        scale,
        // Its own slice of the same view: the sky, down to the horizon.
        focus: { x: left / (picture.width - view), y: 0 },
        box: { x: n * width, y: 0, width, height: BAND.height },
      };
    }),
  );
  return card(
    <div style={{ display: "flex", flexDirection: "column" }}>
      {/* eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element */}
      <img src={src} width={BAND.width} height={BAND.height} />
      <div
        style={{
          width: CARD_SIZE.width,
          height: CARD_SIZE.height - BAND.height,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          padding: "44px 64px 52px",
        }}
      >
        <div
          style={{
            width: 780,
            fontSize: 72,
            fontWeight: 700,
            lineHeight: 1,
            letterSpacing: -3.2,
          }}
        >
          {homeTexts(locale).card.title}
        </div>
        <CardLogo />
      </div>
    </div>,
  );
}

/** Four works that differ in color mode and algorithm. */
export const editorCard = (locale: Locale) =>
  renderCard({
    ...shellTexts(locale).editorPage.card,
    pictures: ["tiger", "v8", "whiskers", "water-lily"].map(picture),
  });

export const effectsCard = (locale: Locale) =>
  renderCard({
    ...effectTexts(locale).index.card,
    pictures: EFFECTS.map(({ id }) =>
      picture(getEffectGuide(id, locale).cover.work),
    ),
  });

export function effectCard(id: EffectId, locale: Locale) {
  const { heading, line, cover } = getEffectGuide(id, locale);
  return renderCard({
    title: heading,
    text: line,
    pictures: [picture(cover.work)],
    colors: recipeColors(workSettings(getWork(cover.work)!)),
  });
}

/** One algorithm of each family, and one more of the largest. */
const ON_THE_CARD: AlgorithmId[] = [
  "floyd-steinberg",
  "bayer-4-4",
  "halftone",
  "line-screen",
  "atkinson",
  "ascii",
];

export const algorithmsCard = (locale: Locale) =>
  renderCard({
    ...algorithmTexts(locale).index.card,
    pictures: ON_THE_CARD.map((id) => ({
      src: specimen(id),
      ...SPECIMEN_SIZE,
      focus: { x: 0.36, y: 0.36 },
    })),
  });

export const algorithmCard = (algorithm: Algorithm, locale: Locale) =>
  renderCard({
    ...algorithmTexts(locale).card(
      algorithm,
      algorithmTexture(algorithm.slug, locale),
    ),
    pictures: [
      {
        src: specimen(algorithm.slug),
        ...SPECIMEN_SIZE,
        focus: { x: 0.42, y: 0.4 },
      },
    ],
  });

export const palettesCard = (locale: Locale) =>
  renderCard({
    ...paletteTexts(locale).index.card,
    pictures: (["gameboy", "pico8", "cga-cyan-magenta", "riso"] as const).map(
      (id) => PALETTE_FIGURES[id],
    ),
  });

export function paletteCard(guide: PaletteGuide, locale: Locale) {
  const [{ preset }] = guidePresets(guide);
  return renderCard({
    ...paletteTexts(locale).card(guide.name, preset.colors.length),
    pictures: [PALETTE_FIGURES[preset.id as PresetId]],
    colors: preset.colors,
  });
}

/** Four works that differ in subject, effect and color. */
export const galleryCard = (locale: Locale) =>
  renderCard({
    ...galleryTexts(locale).index.card,
    pictures: ["tiger", "watermelon", "liquid", "stately-saturn"].map(picture),
  });

export const workPageCard = (work: Work, locale: Locale) =>
  renderCard({
    title: workTitle(work, locale),
    text: `${workCaption(work, locale)}.`,
    pictures: [picture(work.slug)],
    colors: recipeColors(workSettings(work)),
  });

/** A car under its cover. */
export const privacyCard = (locale: Locale) =>
  renderCard({
    ...privacyTexts(locale).card,
    pictures: [picture("parked")],
  });
