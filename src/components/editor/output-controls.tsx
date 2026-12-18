"use client";

import { useState } from "react";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { DEFAULT_SETTINGS, MIN_SCALE } from "@/lib/editor/settings";
import { Label } from "@/components/ui/label";
import { SliderField } from "./slider-field";

/** The Output section: the size the image is dithered at. */
export function OutputControls() {
  const { status, source, settings } = useEditorState();
  const { update, commit } = useEditorActions();
  const disabled = status === "empty";
  // Before an image loads, settings are stored and rendered on arrival.
  const apply = status === "ready" ? commit : update;
  const sourceWidth = source?.pixels.width ?? 0;
  const sourceHeight = source?.pixels.height ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <SliderField
        id="dither-scale"
        label="Processing scale"
        value={settings.scale}
        defaultValue={DEFAULT_SETTINGS.scale}
        min={MIN_SCALE}
        max={1}
        step={0.01}
        disabled={disabled}
        format={(v) => `${Math.round(v * 100)}%`}
        onChange={(scale) => update({ scale })}
        onCommit={(scale) => apply({ scale })}
      />

      {source && (
        <WidthField
          // Remount when the scale changes elsewhere so the draft resyncs.
          key={`${sourceWidth}-${settings.scale}`}
          width={Math.max(1, Math.round(sourceWidth * settings.scale))}
          height={Math.max(1, Math.round(sourceHeight * settings.scale))}
          maxWidth={sourceWidth}
          disabled={disabled}
          onCommit={(width) =>
            apply({
              scale: Math.min(1, Math.max(MIN_SCALE, width / sourceWidth)),
            })
          }
        />
      )}
    </div>
  );
}

/** Output size in pixels; typing a width sets the processing scale. */
function WidthField({
  width,
  height,
  maxWidth,
  disabled,
  onCommit,
}: {
  width: number;
  height: number;
  maxWidth: number;
  disabled: boolean;
  onCommit: (width: number) => void;
}) {
  const [draft, setDraft] = useState(String(width));
  const minWidth = Math.max(1, Math.ceil(maxWidth * MIN_SCALE));

  function submit() {
    const value = Number.parseInt(draft, 10);
    if (!Number.isFinite(value)) {
      setDraft(String(width));
      return;
    }
    const clamped = Math.min(maxWidth, Math.max(minWidth, value));
    setDraft(String(clamped));
    if (clamped !== width) onCommit(clamped);
  }

  return (
    <div className="flex items-center gap-2">
      <Label
        htmlFor="output-width"
        className="text-label text-fg-muted mr-auto"
      >
        Output size
      </Label>
      <input
        id="output-width"
        type="number"
        inputMode="numeric"
        min={minWidth}
        max={maxWidth}
        value={draft}
        disabled={disabled}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={submit}
        onKeyDown={(event) => {
          if (event.key === "Enter") submit();
        }}
        aria-describedby="output-height"
        className="border-input bg-raised text-readout focus-visible:outline-focus h-8 w-20 rounded-md border px-2 text-right outline-none focus-visible:outline-2"
      />
      <span id="output-height" className="text-readout text-fg-muted">
        × {height} px
      </span>
    </div>
  );
}
