"use client";

import { useDebouncedCallback } from "use-debounce";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useEditorTexts } from "@/i18n/texts";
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
  const { knockout: t } = useEditorTexts();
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
          {t.label}
        </Label>
        <InfoTip label={t.label}>{t.info}</InfoTip>
        <p id="knockout-hint" className="sr-only">
          {t.info}
        </p>
        {knockout.enabled && (
          <>
            <label htmlFor="knockout-color" className="sr-only">
              {t.color}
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
            label={t.tolerance}
            value={knockout.tolerance}
            defaultValue={DEFAULT_SETTINGS.knockout.tolerance}
            min={KNOCKOUT_LIMITS.tolerance.min}
            max={KNOCKOUT_LIMITS.tolerance.max}
            step={1}
            disabled={disabled}
            readout={WHOLE_PERCENT}
            onChange={(tolerance) => update(set({ tolerance }))}
            onCommit={(tolerance) => apply(set({ tolerance }))}
            info={t.toleranceInfo}
          />
          <SliderField
            id="knockout-feather"
            label={t.feather}
            value={knockout.feather}
            defaultValue={DEFAULT_SETTINGS.knockout.feather}
            min={KNOCKOUT_LIMITS.feather.min}
            max={KNOCKOUT_LIMITS.feather.max}
            step={1}
            disabled={disabled}
            readout={WHOLE_PERCENT}
            onChange={(feather) => update(set({ feather }))}
            onCommit={(feather) => apply(set({ feather }))}
            info={t.featherInfo}
          />
        </>
      )}
    </div>
  );
}
