import {
  ALGORITHM_SWATCHES,
  ALGORITHMS,
  algorithmsByCategory,
  isAlgorithmId,
} from "@/lib/algorithms";
import { useOptionPreview } from "@/hooks/use-option-preview";
import { useEditorTexts } from "@/i18n/texts";
import type { DitherChoice } from "@/lib/editor/settings";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const CATEGORIES = algorithmsByCategory();
const SWATCH_INDEX = new Map<DitherChoice, number>([
  ...ALGORITHMS.map((algorithm, index) => [algorithm.slug, index] as const),
  ["none", ALGORITHMS.length],
]);

/** Family heads: an eyebrow, with how many the family holds. */
const groupLabel =
  "text-eyebrow text-fg-muted flex justify-between gap-2 px-2 pt-3 pb-1.5";

const isDitherChoice = (value: string): value is DitherChoice =>
  value === "none" || isAlgorithmId(value);

/**
 * A gray ramp dithered with the algorithm, cut from one small sprite: how
 * its texture looks, dark to light, at one screen pixel per image pixel.
 */
function Swatch({ choice }: { choice: DitherChoice }) {
  const index = SWATCH_INDEX.get(choice) ?? 0;
  return (
    <span
      aria-hidden="true"
      className="pixelated ring-line inline-block h-6 w-12 shrink-0 ring-1"
      style={{
        backgroundImage: `url(${ALGORITHM_SWATCHES.src})`,
        backgroundPosition: `0 -${index * ALGORITHM_SWATCHES.height}px`,
      }}
    />
  );
}

/**
 * The algorithm, picked by its texture: every option shows its swatch, and
 * on the image, what it makes of it.
 */
export function AlgorithmPicker({
  value,
  onChange,
  disabled,
  describedBy,
}: {
  value: DitherChoice;
  onChange: (value: DitherChoice) => void;
  disabled: boolean;
  describedBy?: string;
}) {
  const { list, content, option } = useOptionPreview();
  const { dither, panel } = useEditorTexts();
  return (
    <Select
      {...list}
      value={value}
      onValueChange={(next) => {
        if (isDitherChoice(next)) onChange(next);
      }}
      disabled={disabled}
    >
      <SelectTrigger
        id="algorithm"
        aria-describedby={describedBy}
        className="h-11 w-full pl-1.5"
      >
        <SelectValue placeholder={dither.choose} />
      </SelectTrigger>
      <SelectContent {...content}>
        {CATEGORIES.map((category) => (
          <SelectGroup key={category.id}>
            <SelectLabel className={groupLabel}>
              {panel.families[category.id]}
              <span aria-hidden="true">{category.algorithms.length}</span>
            </SelectLabel>
            {category.algorithms.map((algorithm) => (
              <SelectItem
                key={algorithm.slug}
                value={algorithm.slug}
                aside={algorithm.year && panel.year(algorithm.year)}
                {...option({ algorithm: algorithm.slug })}
              >
                <span className="flex items-center gap-3">
                  <Swatch choice={algorithm.slug} />
                  {panel.algorithms[algorithm.slug]}
                </span>
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
        <SelectGroup>
          <SelectLabel className={groupLabel}>{dither.none}</SelectLabel>
          <SelectItem value="none" {...option({ algorithm: "none" })}>
            <span className="flex items-center gap-3">
              <Swatch choice="none" />
              {panel.noAlgorithm}
            </span>
          </SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
