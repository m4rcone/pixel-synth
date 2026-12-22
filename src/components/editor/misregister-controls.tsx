"use client";

import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { inkList } from "@/lib/editor/inks";
import { PIXELS } from "@/lib/editor/readouts";
import { DEFAULT_SETTINGS, MISREGISTER_LIMITS } from "@/lib/editor/settings";
import { getPalettePreset } from "@/lib/palettes";
import { SeedField } from "./seed-field";
import { SliderField } from "./slider-field";

/**
 * Misregistration, for looks that print more than one ink: how far each
 * one's plate lands from its place, and the seed that draws the directions.
 * A single ink has nothing to be out of register with, so the control goes.
 */
export function MisregisterControls() {
  const { status, settings, resultPalette } = useEditorState();
  const { update, commit } = useEditorActions();
  const disabled = status === "empty";
  // Before an image loads, settings are stored and rendered on arrival.
  const apply = status === "ready" ? commit : update;
  const { color } = settings;
  // The colors a palette prints: the preset's, the custom list, or what the
  // last render took from the image.
  const palette =
    color.mode !== "palette"
      ? null
      : color.palette === "custom"
        ? color.custom
        : color.palette === "extracted"
          ? (resultPalette ?? [])
          : [...(getPalettePreset(color.palette)?.colors ?? [])];
  if (inkList(settings, palette).inks.length < 2) return null;

  return (
    <div className="flex flex-col gap-4">
      <SliderField
        id="misregister"
        label="Misregistration"
        value={settings.misregister}
        defaultValue={DEFAULT_SETTINGS.misregister}
        min={MISREGISTER_LIMITS.min}
        max={MISREGISTER_LIMITS.max}
        step={1}
        disabled={disabled}
        readout={PIXELS}
        onChange={(misregister) => update({ misregister })}
        onCommit={(misregister) => apply({ misregister })}
        info="Prints each ink this far off its place, each in a direction of its own, the way plates land on a risograph or a screen press. Plates and SVG exports stay in register."
      />
      {settings.misregister > 0 && <SeedField id="misregister-seed" />}
    </div>
  );
}
