"use client";

import { ChevronRight } from "lucide-react";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import {
  DEFAULT_FILTERS,
  FILTER_LIMITS,
  type Filters,
} from "@/lib/editor/settings";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { InfoTip } from "./info-tip";
import { SeedField } from "./seed-field";
import { SliderField } from "./slider-field";

type FilterField = {
  key: keyof Filters;
  label: string;
  step?: number;
  /** Formats the stored value (brightness is shown centered on 0). */
  format?: (value: number) => string;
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

const decimals = (v: number) => v.toFixed(2);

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
    format: (v) => decimals(v - 1),
  },
  { key: "gamma", label: "Gamma", format: decimals, scale: gammaScale },
];

/** Behind "More filters": levels points, color and texture. */
const MORE_FIELDS: FilterField[] = [
  {
    key: "blackPoint",
    label: "Black point",
    step: 1,
    format: String,
    limit: (v, f) => Math.min(v, f.whitePoint - 1),
  },
  {
    key: "whitePoint",
    label: "White point",
    step: 1,
    format: String,
    limit: (v, f) => Math.max(v, f.blackPoint + 1),
  },
  {
    key: "saturation",
    label: "Saturation",
    format: (v) => decimals(v - 1),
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
    format = decimals,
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
      format={(position) => format(scale.fromSlider(position))}
      onChange={(position) =>
        update(setFilter(key, scale.fromSlider(position), limit))
      }
      onCommit={(position) =>
        commit(setFilter(key, scale.fromSlider(position), limit))
      }
      info={info}
    />
  );
  // Said on the closed disclosure, so hidden changes are never a surprise.
  const changed = MORE_FIELDS.filter(
    ({ key }) => settings.filters[key] !== DEFAULT_FILTERS[key],
  ).length;

  return (
    <div className="flex flex-col gap-3">
      {MAIN_FIELDS.map(field)}
      <div className="flex h-8 items-center gap-2">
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
      <details className="group">
        <summary className="text-label text-fg-muted hover:text-fg-strong focus-visible:ring-focus flex h-8 cursor-pointer list-none items-center gap-2 transition-colors focus-visible:ring-2 focus-visible:outline-hidden">
          <ChevronRight
            aria-hidden="true"
            className="size-3.5 transition-transform group-open:rotate-90 motion-reduce:transition-none"
          />
          More filters
          {changed > 0 && (
            <span className="text-fg ml-auto">{changed} changed</span>
          )}
        </summary>
        <div className="flex flex-col gap-3 pt-2">
          {MORE_FIELDS.map(field)}
          {/* The noise is seeded: a new seed, a new grain. */}
          {settings.filters.noise > 0 && <SeedField id="filter-seed" />}
        </div>
      </details>
    </div>
  );
}
