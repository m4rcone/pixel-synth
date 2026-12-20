"use client";

import { useState } from "react";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import {
  clampPrintWidth,
  convertPrint,
  formatMm,
  MIN_DOT_MM,
  pixelMm,
  PRINT_UNITS,
  printHeight,
  type PrintSize,
  type PrintUnit,
} from "@/lib/editor/print";
import {
  DEFAULT_SETTINGS,
  MIN_SCALE,
  processedSize,
} from "@/lib/editor/settings";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { InfoTip } from "./info-tip";
import { SliderField } from "./slider-field";

/** The width a print size starts at: about a sheet's, in the visitor's unit. */
function startingPrint(): PrintSize {
  // Inches where paper is measured in them.
  const imperial = /^en-(US|CA)\b/.test(navigator.language);
  return imperial ? { width: 8, unit: "in" } : { width: 200, unit: "mm" };
}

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

      <PrintControls />
    </div>
  );
}

/**
 * The size the image prints at: a width, in the visitor's unit. Exports
 * carry it; the pixels stay as they are.
 */
function PrintControls() {
  const { source, settings, print } = useEditorState();
  const { setPrint } = useEditorActions();
  const size = source ? processedSize(source.pixels, settings.scale) : null;
  const dot = size && print ? pixelMm(size.width, print) : null;

  return (
    <div className="border-line flex flex-col gap-3 border-t pt-4">
      <div className="flex h-6 items-center gap-2">
        <Checkbox
          id="print-size"
          checked={!!print}
          onCheckedChange={(checked) =>
            setPrint(checked === true ? startingPrint() : null)
          }
        />
        <Label htmlFor="print-size" className="text-label text-fg-muted">
          Print size
        </Label>
        <InfoTip label="Print size">
          The width the image prints at. PNG, plates and SVG exports carry it,
          so layout, RIP and laser software open them at that size. The pixels
          stay the same: a larger print makes each one larger.
        </InfoTip>
      </div>

      {print && (
        <>
          <div className="flex items-center gap-2">
            <Label
              htmlFor="print-width"
              className="text-label text-fg-muted mr-auto"
            >
              Width
            </Label>
            <PrintWidthField
              key={`${print.width}-${print.unit}`}
              print={print}
              onCommit={(width) => setPrint({ ...print, width })}
            />
            <Segmented
              label="Unit"
              className="w-auto"
              value={print.unit}
              options={PRINT_UNITS.map((unit) => ({
                value: unit,
                label: unit,
              }))}
              onChange={(unit: PrintUnit) =>
                setPrint(convertPrint(print, unit))
              }
            />
          </div>
          {size && dot !== null && (
            <p id="print-readout" className="text-readout text-fg-muted">
              {print.width} × {printHeight(size, print)} {print.unit} · one
              pixel is {formatMm(dot)}
            </p>
          )}
          {dot !== null && dot < MIN_DOT_MM && (
            <p className="text-hint text-fg-muted">
              Fine on paper. On film, mesh or a transfer, marks under{" "}
              {formatMm(MIN_DOT_MM)} may not hold: lower the processing scale or
              print larger.
            </p>
          )}
        </>
      )}
    </div>
  );
}

/** The print width, typed; the unit beside it. */
function PrintWidthField({
  print,
  onCommit,
}: {
  print: PrintSize;
  onCommit: (width: number) => void;
}) {
  const [draft, setDraft] = useState(String(print.width));

  function submit() {
    const width = clampPrintWidth(Number.parseFloat(draft), print.unit);
    if (width === null) {
      setDraft(String(print.width));
      return;
    }
    setDraft(String(width));
    if (width !== print.width) onCommit(width);
  }

  return (
    <input
      id="print-width"
      type="number"
      inputMode="decimal"
      min={0}
      step="any"
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={submit}
      onKeyDown={(event) => {
        if (event.key === "Enter") submit();
      }}
      aria-describedby="print-readout"
      className="border-input bg-raised text-readout focus-visible:outline-focus h-8 w-20 rounded-md border px-2 text-right outline-none focus-visible:outline-2"
    />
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
