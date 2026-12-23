import { LocaleLink } from "@/components/locale-link";
import { focusRing } from "@/components/ui/link-styles";
import type { Locale } from "@/i18n/locale";
import { panelTexts, shellTexts } from "@/i18n/pages";
import {
  ALGORITHM_SWATCHES,
  ALGORITHMS,
  getAlgorithm,
  type AlgorithmId,
  type AlgorithmInfo,
} from "@/lib/algorithms";
import { paletteHref } from "@/lib/palette-guides";
import {
  getPalettePreset,
  paletteStripes,
  type PaletteId,
} from "@/lib/palettes";
import { cn } from "@/lib/utils";

const row = cn(
  "border-line hover:bg-hover text-label flex h-12 items-center gap-4 border-t transition-colors",
  focusRing,
);
const note = "text-fg-muted ml-auto pr-2 font-normal";

const { src, width, height } = ALGORITHM_SWATCHES;

/** Algorithms, as the editor's list shows them: a gray ramp and a name. */
export function AlgorithmLinks({
  locale,
  slugs,
}: {
  locale: Locale;
  slugs: readonly AlgorithmId[];
}) {
  const { algorithms, year: when } = panelTexts(locale);
  return (
    <ul className="border-line border-b">
      {slugs.map((slug) => {
        const { year }: AlgorithmInfo = getAlgorithm(slug)!;
        const place = ALGORITHMS.findIndex((a) => a.slug === slug);
        return (
          <li key={slug}>
            <LocaleLink
              locale={locale}
              href={`/algorithms/${slug}`}
              note="none"
              className={row}
            >
              <span
                aria-hidden="true"
                className="pixelated shrink-0"
                style={{
                  width,
                  height,
                  backgroundImage: `url(${src})`,
                  backgroundPositionY: -place * height,
                }}
              />
              {algorithms[slug]}
              {year && <span className={note}>{when(year)}</span>}
            </LocaleLink>
          </li>
        );
      })}
    </ul>
  );
}

/** Palettes: their colors, name and how many. */
export function PaletteLinks({
  locale,
  ids,
}: {
  locale: Locale;
  ids: readonly string[];
}) {
  const { palettes } = panelTexts(locale);
  return (
    <ul className="border-line border-b">
      {ids.map((id) => {
        const { colors } = getPalettePreset(id)!;
        return (
          <li key={id}>
            <LocaleLink
              locale={locale}
              href={paletteHref(id)}
              note="none"
              className={row}
            >
              <span
                aria-hidden="true"
                className="shrink-0"
                style={{ width, height, background: paletteStripes(colors) }}
              />
              {palettes[id as PaletteId]}
              <span className={note}>
                {shellTexts(locale).colors(colors.length)}
              </span>
            </LocaleLink>
          </li>
        );
      })}
    </ul>
  );
}
