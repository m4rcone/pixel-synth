"use client";

import { useDebouncedCallback } from "use-debounce";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { WHOLE_PERCENT } from "@/lib/editor/readouts";
import {
  DEFAULT_SETTINGS,
  KNOCKOUT_LIMITS,
  type EditorSettings,
  type Knockout,
} from "@/lib/editor/settings";
import { Checkbox } from "@/components/ui/checkbox";
import { ColorInput } from "@/components/ui/color-input";
import { Label } from "@/components/ui/label";
import { InfoTip } from "./info-tip";
import { SliderField } from "./slider-field";

const HINT =
  "Leaves out what would print in one color, for a print on something of that color: a black shirt needs no black. Where the color fades into the others, the cut thins out into dots, as film for DTF needs.";

const set =
  (patch: Partial<Knockout>) =>
  ({ knockout }: EditorSettings) => ({ knockout: { ...knockout, ...patch } });

/**
 * The knockout: a color cut out of the image before the dither, how close
 * to it a color has to be to go altogether, and how far the cut fades.
 */
export function KnockoutControls() {
  const { status, settings } = useEditorState();
  const { update, commit } = useEditorActions();
  const disabled = status === "empty";
  // Before an image loads, settings are stored and rendered on arrival.
  const apply = status === "ready" ? commit : update;
  const { knockout } = settings;
  // Native color pickers fire continuously; render once they settle.
  // Flushed on unmount: a pending render must not be dropped.
  const settle = useDebouncedCallback(() => commit(), 150, {
    flushOnExit: true,
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-8 items-center gap-2">
        <Checkbox
          id="knockout"
          checked={knockout.enabled}
          onCheckedChange={(checked) =>
            apply(set({ enabled: checked === true }))
          }
          disabled={disabled}
          aria-describedby="knockout-hint"
        />
        <Label htmlFor="knockout" className="text-label">
          Knock out a color
        </Label>
        <InfoTip label="Knock out a color">{HINT}</InfoTip>
        <p id="knockout-hint" className="sr-only">
          {HINT}
        </p>
        {knockout.enabled && (
          <>
            <label htmlFor="knockout-color" className="sr-only">
              Color to knock out
            </label>
            <ColorInput
              id="knockout-color"
              className="ml-auto"
              value={knockout.color.toLowerCase()}
              disabled={disabled}
              onChange={(event) => {
                update(set({ color: event.target.value }));
                if (status === "ready") settle();
              }}
            />
          </>
        )}
      </div>
      {knockout.enabled && (
        <>
          <SliderField
            id="knockout-tolerance"
            label="Tolerance"
            value={knockout.tolerance}
            defaultValue={DEFAULT_SETTINGS.knockout.tolerance}
            min={KNOCKOUT_LIMITS.tolerance.min}
            max={KNOCKOUT_LIMITS.tolerance.max}
            step={1}
            disabled={disabled}
            readout={WHOLE_PERCENT}
            onChange={(tolerance) => update(set({ tolerance }))}
            onCommit={(tolerance) => apply(set({ tolerance }))}
            info="How close to the color a pixel has to be to go altogether. 0% takes only the color itself."
          />
          <SliderField
            id="knockout-feather"
            label="Feather"
            value={knockout.feather}
            defaultValue={DEFAULT_SETTINGS.knockout.feather}
            min={KNOCKOUT_LIMITS.feather.min}
            max={KNOCKOUT_LIMITS.feather.max}
            step={1}
            disabled={disabled}
            readout={WHOLE_PERCENT}
            onChange={(feather) => update(set({ feather }))}
            onCommit={(feather) => apply(set({ feather }))}
            info="How much further the cut fades out. Pixels there thin out into dots, brighter the fewer they are, so over the color they still add up to the image. 0% cuts a hard edge."
          />
        </>
      )}
    </div>
  );
}
