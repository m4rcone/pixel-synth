import Link from "next/link";
import { focusRing } from "@/components/ui/link-styles";
import {
  ALGORITHM_SWATCHES,
  ALGORITHMS,
  getAlgorithm,
  type AlgorithmId,
  type AlgorithmInfo,
} from "@/lib/algorithms";
import { paletteHref } from "@/lib/palette-guides";
import { getPalettePreset, paletteStripes } from "@/lib/palettes";
import { cn } from "@/lib/utils";

const row = cn(
  "border-line hover:bg-hover text-label flex h-12 items-center gap-4 border-t transition-colors",
  focusRing,
);
const note = "text-fg-muted ml-auto pr-2 font-normal";

const { src, width, height } = ALGORITHM_SWATCHES;

/** Algorithms, as the editor's list shows them: a gray ramp and a name. */
export function AlgorithmLinks({ slugs }: { slugs: readonly AlgorithmId[] }) {
  return (
    <ul className="border-line border-b">
      {slugs.map((slug) => {
        const { shortName, year }: AlgorithmInfo = getAlgorithm(slug)!;
        const place = ALGORITHMS.findIndex((a) => a.slug === slug);
        return (
          <li key={slug}>
            <Link href={`/algorithms/${slug}`} className={row}>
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
              {shortName}
              {year && <span className={note}>{year}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Palettes: their colors, name and how many. */
export function PaletteLinks({ ids }: { ids: readonly string[] }) {
  return (
    <ul className="border-line border-b">
      {ids.map((id) => {
        const { name, colors } = getPalettePreset(id)!;
        return (
          <li key={id}>
            <Link href={paletteHref(id)} className={row}>
              <span
                aria-hidden="true"
                className="shrink-0"
                style={{ width, height, background: paletteStripes(colors) }}
              />
              {name}
              <span className={note}>{colors.length} colors</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
