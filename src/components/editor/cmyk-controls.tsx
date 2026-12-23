"use client";

import type { ReactNode } from "react";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useEditorTexts } from "@/i18n/texts";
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
  inks: readonly { id: string; color: string; offset: number }[];
  /** As many columns as inks. */
  columns: string;
  /** What the inks do, behind the info button. */
  children: ReactNode;
}) {
  const { settings } = useEditorState();
  const { color: t, inks: names, panel } = useEditorTexts();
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
              {names[ink.id]}
              {screens && (
                <span>
                  <span className="sr-only">{t.screenAt}</span>
                  {panel.readout(
                    `${inkAngle(settings.screen.angle, ink.offset)}°`,
                  )}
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
  const { color: t, panel } = useEditorTexts();
  const disabled = status === "empty";
  const apply = status === "ready" ? commit : update;
  const setBlack = (set: typeof update, black: number) =>
    set(({ color }) => ({ color: { ...color, black } }));

  return (
    <div className="flex flex-col gap-4">
      <InkSwatches
        id="cmyk-inks"
        label={t.inks}
        inks={INKS}
        columns="grid-cols-4"
      >
        {hasScreen(settings) ? `${t.inksInfo} ${t.inksAngles}` : t.inksInfo}
      </InkSwatches>
      <SliderField
        id="cmyk-black"
        label={panel.blackInk}
        value={settings.color.black}
        defaultValue={DEFAULT_SETTINGS.color.black}
        min={0}
        max={1}
        step={0.01}
        disabled={disabled}
        readout={PERCENT}
        onChange={(black) => setBlack(update, black)}
        onCommit={(black) => setBlack(apply, black)}
        info={t.blackInfo}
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
  const { color: t } = useEditorTexts();
  return (
    <InkSwatches
      id="rgb-lights"
      label={t.lights}
      inks={LIGHTS}
      columns="grid-cols-3"
    >
      {hasScreen(settings) ? `${t.lightsInfo} ${t.lightsAngles}` : t.lightsInfo}
    </InkSwatches>
  );
}
