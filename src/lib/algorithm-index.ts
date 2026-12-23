/** What the algorithm index shows of each algorithm, from the catalog. */

import type { IndexFamily } from "@/components/algorithm-index";
import type { Locale } from "@/i18n/locale";
import { panelTexts, shellTexts } from "@/i18n/pages";
import {
  ALGORITHM_CATEGORIES,
  ALGORITHMS,
  type AlgorithmInfo,
} from "@/lib/algorithms";
import { specimen, specimenAlt, specimenHref } from "@/lib/specimens";

/** Who made it and when, as far as the catalog knows. */
export function originOf({ year, author }: AlgorithmInfo, locale: Locale) {
  const by = author && shellTexts(locale).author(author);
  const when = year && panelTexts(locale).year(year);
  if (when && by) return `${by}, ${when}`;
  return by ?? when ?? "";
}

export function algorithmIndex(locale: Locale): IndexFamily[] {
  const { algorithms, families, year: when } = panelTexts(locale);
  return ALGORITHM_CATEGORIES.map(({ id }) => ({
    id,
    name: families[id],
    entries: ALGORITHMS.flatMap((algorithm, swatch) => {
      const { slug, category, year }: (typeof ALGORITHMS)[number] = algorithm;
      return category === id
        ? [
            {
              slug,
              name: algorithms[slug],
              origin: originOf(algorithm, locale),
              year: year && when(year),
              swatch,
              picture: { src: specimen(slug), alt: specimenAlt(slug, locale) },
              tryHref: specimenHref(slug),
            },
          ]
        : [];
    }),
  }));
}
