/** What the algorithm index shows of each algorithm, from the catalog. */

import type { IndexFamily } from "@/components/algorithm-index";
import {
  ALGORITHM_CATEGORIES,
  ALGORITHMS,
  type AlgorithmInfo,
} from "@/lib/algorithms";
import { specimen, specimenAlt, specimenHref } from "@/lib/specimens";

/** Who made it and when, as far as the catalog knows. */
export function originOf({ year, author }: AlgorithmInfo) {
  const by = author?.replace(" & ", " and ");
  if (year && by) return `${by}, ${year}`;
  return by ?? year ?? "";
}

export const ALGORITHM_INDEX: IndexFamily[] = ALGORITHM_CATEGORIES.map(
  ({ id, name }) => ({
    id,
    name,
    entries: ALGORITHMS.flatMap((algorithm, swatch) =>
      algorithm.category === id
        ? [
            {
              slug: algorithm.slug,
              name: algorithm.shortName,
              origin: originOf(algorithm),
              year: algorithm.year,
              swatch,
              picture: {
                src: specimen(algorithm.slug),
                alt: specimenAlt(algorithm.slug),
              },
              tryHref: specimenHref(algorithm.slug),
            },
          ]
        : [],
    ),
  }),
);
