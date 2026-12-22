"use client";

import type { ReactNode } from "react";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { getAlgorithm } from "@/lib/algorithms";
import { inkAngle, INKS, LIGHTS } from "@/lib/editor/inks";
import { PERCENT } from "@/lib/editor/readouts";
import { DEFAULT_SETTINGS, type EditorSettings } from "@/lib/editor/settings";
import { cn } from "@/lib/utils";
import { InfoTip } from "./info-tip";
import { SliderField } from "./slider-field";

/** Whether the look is drawn with a halftone screen, which has an angle. */
const hasScreen = ({ algorithm }: EditorSettings) =>
  algorithm !== "none" && getAlgorithm(algorithm)?.category === "screen";

/**
 * The inks a mode dithers one by one, as swatches with their names, and
 * their screen angles when a halftone screen is selected.
 */
function InkSwatches({
  id,
  label,
  inks,
  columns,
  children,
}: {
  id: string;
  label: string;
  inks: readonly { id: string; name: string; color: string; offset: number }[];
  /** As many columns as inks. */
  columns: string;
  /** What the inks do, behind the info button. */
  children: ReactNode;
}) {
  const { settings } = useEditorState();
  const screens = hasScreen(settings);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1.5">
        <span id={id} className="text-label text-fg-muted">
          {label}
        </span>
        <InfoTip label={label}>{children}</InfoTip>
      </div>
      <ul aria-labelledby={id} className={cn("grid gap-1.5", columns)}>
        {inks.map((ink) => (
          <li key={ink.id} className="flex flex-col gap-1">
            <span
              aria-hidden="true"
              className="border-line-strong block h-3.5 border"
              style={{ background: ink.color }}
            />
            <span className="text-readout text-fg-muted flex flex-col">
              {ink.name}
              {screens && (
                <span>
                  <span className="sr-only">screen at </span>
                  {inkAngle(settings.screen.angle, ink.offset)}°
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The CMYK color mode: the four process inks (with their screen angles when
 * a halftone screen is selected) and how much of the gray black prints.
 */
export function CmykControls() {
  const { status, settings } = useEditorState();
  const { update, commit } = useEditorActions();
  const disabled = status === "empty";
  const apply = status === "ready" ? commit : update;
  const setBlack = (set: typeof update, black: number) =>
    set(({ color }) => ({ color: { ...color, black } }));

  return (
    <div className="flex flex-col gap-4">
      <InkSwatches
        id="cmyk-inks"
        label="Inks"
        inks={INKS}
        columns="grid-cols-4"
      >
        Each ink is dithered on its own, then overprinted on white paper.
        {hasScreen(settings) &&
          " The screen angle sets black; the other inks keep the classic 30° and 45° offsets, so the screens form rosettes instead of moiré."}
      </InkSwatches>
      <SliderField
        id="cmyk-black"
        label="Black ink"
        value={settings.color.black}
        defaultValue={DEFAULT_SETTINGS.color.black}
        min={0}
        max={1}
        step={0.01}
        disabled={disabled}
        readout={PERCENT}
        onChange={(black) => setBlack(update, black)}
        onCommit={(black) => setBlack(apply, black)}
        info="How much of the gray that cyan, magenta and yellow share prints in black instead. 0% prints no black."
      />
    </div>
  );
}

/**
 * The RGB color mode: the three lights (with their screen angles when a
 * halftone screen is selected). Nothing to set: they add up as they are.
 */
export function RgbControls() {
  const { settings } = useEditorState();
  return (
    <InkSwatches
      id="rgb-lights"
      label="Lights"
      inks={LIGHTS}
      columns="grid-cols-3"
    >
      Red, green and blue are dithered each on its own, then added up on black,
      the way a screen makes its colors: eight in all.
      {hasScreen(settings) &&
        " The screen angle sets green; red and blue sit 30° to either side, so the screens form rosettes instead of moiré."}
    </InkSwatches>
  );
}
