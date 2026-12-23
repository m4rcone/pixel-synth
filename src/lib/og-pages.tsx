import type { Locale } from "@/i18n/locale";
import { effectTexts, homeTexts, privacyTexts, shellTexts } from "@/i18n/pages";
import { getEffectGuide } from "@/lib/effect-guides";
import { EFFECTS, type EffectId } from "@/lib/effects";
import {
  CARD_SIZE,
  card,
  CardLogo,
  layOut,
  renderCard,
  type CardPicture,
} from "@/lib/og-card";
import { recipeColors } from "@/lib/recipe";
import { STAGE_LOOKS } from "@/lib/stage";
import { getWorkGuide } from "@/lib/work-guides";
import { getWork, workResult, workSettings } from "@/lib/works";

/** The social cards of the pages that are in more than one language. */

/** A gallery work, as a card shows it. */
function picture(slug: string): CardPicture {
  const { still, width, height } = workResult(getWork(slug)!);
  return { src: still, width, height, focus: getWorkGuide(slug).focus };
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

/** A car under its cover. */
export const privacyCard = (locale: Locale) =>
  renderCard({
    ...privacyTexts(locale).card,
    pictures: [picture("parked")],
  });
