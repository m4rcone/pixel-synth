"use client";

import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { CENTERED, DECIMALS, WHOLE, type Readout } from "@/lib/editor/readouts";
import {
  DEFAULT_FILTERS,
  FILTER_LIMITS,
  type Filters,
} from "@/lib/editor/settings";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Fold } from "./fold";
import { InfoTip } from "./info-tip";
import { SeedField } from "./seed-field";
import { SliderField } from "./slider-field";

type FilterField = {
  key: keyof Filters;
  label: string;
  step?: number;
  /** How the stored value reads (brightness, centered on 0). */
  readout?: Readout;
  /** Slider position ↔ stored value, for a slider that isn't linear. */
  scale?: {
    toSlider: (value: number) => number;
    fromSlider: (position: number) => number;
  };
  /**
   * Holds the value back from another filter (levels points can't cross).
   * Only the value is limited, never the slider's range, so its scale stays
   * put and it can always move away from the other point.
   */
  limit?: (value: number, filters: Filters) => number;
  /** What the filter does, where its name doesn't say. */
  info?: string;
};

// Gamma on a log scale, so 1 sits in the middle of 1/3 … 3.
const LOG_3 = Math.log(3);
const gammaScale = {
  // Rounded so the ends are exactly -1 and 1 (slider steps start there).
  toSlider: (gamma: number) =>
    Math.round((Math.log(gamma) / LOG_3) * 1e6) / 1e6,
  // Clamped: 1/3 would round to 0.33, below the limit (and off the slider).
  fromSlider: (position: number) =>
    Math.min(
      FILTER_LIMITS.gamma.max,
      Math.max(FILTER_LIMITS.gamma.min, Math.round(3 ** position * 100) / 100),
    ),
};

/** Shown at all times: the three that change a dither the most often. */
const MAIN_FIELDS: FilterField[] = [
  { key: "contrast", label: "Contrast" },
  {
    key: "brightness",
    label: "Brightness",
    readout: CENTERED,
  },
  { key: "gamma", label: "Gamma", scale: gammaScale },
];

/** Behind "More filters", after Invert: levels points, color and texture. */
const MORE_FIELDS: FilterField[] = [
  {
    key: "blackPoint",
    label: "Black point",
    step: 1,
    readout: WHOLE,
    limit: (v, f) => Math.min(v, f.whitePoint - 1),
  },
  {
    key: "whitePoint",
    label: "White point",
    step: 1,
    readout: WHOLE,
    limit: (v, f) => Math.max(v, f.blackPoint + 1),
  },
  {
    key: "saturation",
    label: "Saturation",
    readout: CENTERED,
  },
  { key: "sharpen", label: "Sharpen" },
  { key: "noise", label: "Noise" },
  { key: "blur", label: "Blur" },
  {
    key: "edges",
    label: "Edges",
    info: "Draws the image’s contours over it in black, so shapes hold where the dither alone would lose them. Higher draws fainter ones too. They are the contours of the image as it came: wash it out with Brightness and the lines stay.",
  },
];

const INVERT_HINT =
  "The negative of the image, taken after the filters: the dither sees its lights and darks, and its hues, swapped.";

const identity = { toSlider: (v: number) => v, fromSlider: (v: number) => v };

export function FilterControls() {
  const { status, settings } = useEditorState();
  const { update, commit } = useEditorActions();
  const disabled = status === "empty";
  // Before an image loads, settings are stored and rendered on arrival.
  const apply = status === "ready" ? commit : update;

  // Limits apply to the latest filters, as the update runs.
  const setFilter =
    (key: keyof Filters, value: number, limit?: FilterField["limit"]) =>
    ({ filters }: { filters: Filters }) => ({
      filters: { ...filters, [key]: limit ? limit(value, filters) : value },
    });

  const field = ({
    key,
    label,
    step = 0.01,
    readout = DECIMALS,
    scale = identity,
    limit,
    info,
  }: FilterField) => (
    <SliderField
      key={key}
      id={`filter-${key}`}
      label={label}
      value={scale.toSlider(settings.filters[key])}
      defaultValue={scale.toSlider(DEFAULT_FILTERS[key])}
      min={scale.toSlider(FILTER_LIMITS[key].min)}
      max={scale.toSlider(FILTER_LIMITS[key].max)}
      step={step}
      disabled={disabled}
      readout={{
        show: (position) => readout.show(scale.fromSlider(position)),
        read: (shown) => scale.toSlider(readout.read(shown)),
      }}
      onChange={(position) =>
        update(setFilter(key, scale.fromSlider(position), limit))
      }
      onCommit={(position) =>
        commit(setFilter(key, scale.fromSlider(position), limit))
      }
      info={info}
    />
  );
  const changed =
    MORE_FIELDS.filter(
      ({ key }) => settings.filters[key] !== DEFAULT_FILTERS[key],
    ).length + Number(settings.invert);

  return (
    <div className="flex flex-col gap-3">
      {MAIN_FIELDS.map(field)}
      <Fold title="More filters" changed={changed}>
        <div className="flex items-center gap-2">
          <Checkbox
            id="filter-invert"
            checked={settings.invert}
            onCheckedChange={(checked) => apply({ invert: checked === true })}
            disabled={disabled}
            aria-describedby="filter-invert-hint"
          />
          <Label htmlFor="filter-invert" className="text-label">
            Invert
          </Label>
          <InfoTip label="Invert">{INVERT_HINT}</InfoTip>
          <p id="filter-invert-hint" className="sr-only">
            {INVERT_HINT}
          </p>
        </div>
        {MORE_FIELDS.map(field)}
        {/* The noise is seeded: a new seed, a new grain. */}
        {settings.filters.noise > 0 && <SeedField id="filter-seed" />}
      </Fold>
    </div>
  );
}
