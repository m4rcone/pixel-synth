"use client";

import { useState } from "react";
import { useDebouncedCallback } from "use-debounce";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useEditorTexts } from "@/i18n/texts";
import { WHOLE } from "@/lib/editor/readouts";
import {
  DEFAULT_SETTINGS,
  dotsAreInk,
  orderedTones,
  type EditorSettings,
  type ToneSlot,
} from "@/lib/editor/settings";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ColorInput } from "@/components/ui/color-input";
import { Segmented } from "@/components/ui/segmented";
import { InfoTip } from "./info-tip";
import { SliderField } from "./slider-field";

const COLOR_COUNTS = ["1", "2", "3"] as const;

/**
 * The bands of two or three colors, the lightest first. The first one has
 * no bound to move: it goes up to white.
 */
const BANDS: ToneSlot[] = ["highlights", "midtones", "shadows"];

function setTone(
  slot: ToneSlot,
  patch: Partial<EditorSettings["tones"][ToneSlot]>,
) {
  return ({ tones }: EditorSettings) => ({
    tones: { ...tones, [slot]: { ...tones[slot], ...patch } },
  });
}

/**
 * Moves a band's upper bound. With three colors the shadows and midtones
 * bounds can't cross: the value stops one step short (the slider's range
 * stays 0–255, as with the levels points).
 */
function setRange(slot: ToneSlot, range: number) {
  return (settings: EditorSettings) => {
    const { tones, colorCount } = settings;
    let limited = range;
    if (colorCount >= 3 && slot === "shadows") {
      limited = Math.max(0, Math.min(range, tones.midtones.range - 1));
    } else if (colorCount >= 3 && slot === "midtones") {
      limited = Math.max(range, tones.shadows.range + 1);
    }
    return setTone(slot, { range: limited })(settings);
  };
}

export function ToneControls() {
  const { status, settings } = useEditorState();
  const { update, commit } = useEditorActions();
  const { color: t, panel } = useEditorTexts();
  const disabled = status === "empty";
  const { colorCount, tones, background } = settings;

  // Native color pickers fire continuously while dragging; render once they settle.
  // Flushed on unmount: a pending render must not be dropped.
  const commitColor = useDebouncedCallback(() => commit(), 150, {
    flushOnExit: true,
  });

  // Unchecking "Transparent" brings back the color it replaced (remembered
  // when it was checked, so a reset in between still restores the default).
  const [lastColor, setLastColor] = useState(
    background ?? DEFAULT_SETTINGS.background ?? "#000000",
  );
  const transparent = background === null;

  const dotColor = (slot: ToneSlot, id: string) => (
    <ColorInput
      id={id}
      value={tones[slot].color.toLowerCase()}
      disabled={disabled}
      onChange={(event) => {
        update(setTone(slot, { color: event.target.value }));
        commitColor();
      }}
    />
  );
  const backgroundLabel = (
    <Label htmlFor="tone-background" className="text-label text-fg-muted">
      {panel.background}
    </Label>
  );
  const backgroundColor = (
    <ColorInput
      id="tone-background"
      aria-describedby="tone-background-hint"
      value={(background ?? lastColor).toLowerCase()}
      disabled={disabled || transparent}
      onChange={(event) => {
        update({ background: event.target.value });
        commitColor();
      }}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-1.5">
        <span className="text-label text-fg-muted">{panel.dotColors}</span>
        <InfoTip label={panel.dotColors}>
          <span className="flex flex-col gap-2">
            {t.dotColorsInfo.map((sentence) => (
              <span key={sentence}>{sentence}</span>
            ))}
          </span>
        </InfoTip>
        <Segmented
          label={panel.dotColors}
          options={COLOR_COUNTS.map((value) => ({
            value,
            // The number, read with what it counts.
            label: (
              <span>
                {value}
                <span className="sr-only">{t.count(Number(value))}</span>
              </span>
            ),
          }))}
          value={String(colorCount) as "1" | "2" | "3"}
          onChange={(value) =>
            commit(({ tones }) => {
              const colorCount = Number(value) as 1 | 2 | 3;
              // A third band needs shadows below midtones.
              return colorCount === 3
                ? { colorCount, tones: orderedTones(tones) }
                : { colorCount };
            })
          }
          disabled={disabled}
          className="ml-auto w-36"
        />
      </div>

      {colorCount > 1 &&
        BANDS.slice(0, colorCount).map((slot) => {
          const label = t.bands[slot];
          const colorId = `tone-${slot}-color`;
          if (slot === "highlights") {
            return (
              <div key={slot} className="flex items-center gap-3">
                {dotColor(slot, colorId)}
                <Label htmlFor={colorId} className="text-label text-fg-muted">
                  <span>
                    {label}
                    <span className="sr-only">{t.ofBand}</span>
                  </span>
                </Label>
              </div>
            );
          }
          return (
            <SliderField
              key={slot}
              id={`tone-${slot}-range`}
              label={label}
              value={tones[slot].range}
              defaultValue={DEFAULT_SETTINGS.tones[slot].range}
              min={0}
              max={255}
              step={1}
              disabled={disabled}
              readout={WHOLE}
              onChange={(range) => update(setRange(slot, range))}
              onCommit={(range) => commit(setRange(slot, range))}
              leading={
                <>
                  <label htmlFor={colorId} className="sr-only">
                    {label + t.ofBand}
                  </label>
                  {dotColor(slot, colorId)}
                </>
              }
            />
          );
        })}

      {/* One color shares its row with the background; more of them make a
          column of swatches, the background's at its foot. */}
      <div className="flex items-center gap-3">
        {colorCount === 1 ? (
          <>
            <Label
              htmlFor="tone-dots-color"
              className="text-label text-fg-muted"
            >
              {panel.dots}
            </Label>
            {dotColor("highlights", "tone-dots-color")}
            {backgroundLabel}
            {backgroundColor}
          </>
        ) : (
          <>
            {backgroundColor}
            {backgroundLabel}
          </>
        )}
        <div className="ml-auto flex items-center gap-2">
          <Checkbox
            id="tone-transparent"
            checked={transparent}
            onCheckedChange={(checked) => {
              if (checked === true && background) setLastColor(background);
              commit({ background: checked === true ? null : lastColor });
            }}
            disabled={disabled}
          />
          <Label htmlFor="tone-transparent">{panel.transparent}</Label>
        </div>
        <p id="tone-background-hint" className="sr-only">
          {dotsAreInk(settings) ? t.darkDots : t.lightDots}
        </p>
      </div>
    </div>
  );
}
