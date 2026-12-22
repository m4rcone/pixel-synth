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
import { PERCENT } from "@/lib/editor/readouts";
import {
  MIN_SCALE,
  processedSize,
  renderSize,
  resolveScale,
  TILE_PERIODS,
  tilePeriod,
  type TileMode,
} from "@/lib/editor/settings";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { Fold } from "./fold";
import { InfoTip } from "./info-tip";
import { SliderField } from "./slider-field";

/** The width a print size starts at: about a sheet's, in the visitor's unit. */
function startingPrint(): PrintSize {
  // Inches where paper is measured in them.
  const imperial = /^en-(US|CA)\b/.test(navigator.language);
  return imperial ? { width: 8, unit: "in" } : { width: 200, unit: "mm" };
}

const TILES: { value: TileMode; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "repeat", label: "Repeat" },
  { value: "mirror", label: "Mirror" },
];

/**
 * The Size section: the pixels the image is dithered at, typed or slid, then
 * the tile and the print size behind a fold.
 */
export function SizeControls() {
  const { status, source, settings, print } = useEditorState();
  const { update, commit } = useEditorActions();
  const disabled = status === "empty";
  // Before an image loads, settings are stored and rendered on arrival.
  const apply = status === "ready" ? commit : update;
  const size = source ? renderSize(source.pixels, settings) : null;
  // Before an image there is no size to open at: the whole of it.
  const image = source?.pixels ?? { width: 1, height: 1 };
  // Back at the size the image opened at, the setting goes back to it too:
  // the next image opens at its own.
  const setting = (scale: number) => {
    const asked = processedSize(image, scale);
    const opened = processedSize(image, null);
    return asked.width === opened.width && asked.height === opened.height
      ? null
      : scale;
  };
  // The scale a typed width asks for, and the width it gives: on a tile,
  // whole patterns.
  const sized = (width: number) => {
    const scale = setting(
      Math.min(1, Math.max(MIN_SCALE, width / image.width)),
    );
    return { scale, width: renderSize(image, { ...settings, scale }).width };
  };

  return (
    <div className="flex flex-col gap-4">
      <SliderField
        id="output-scale"
        label="Output size"
        value={resolveScale(settings.scale, image)}
        defaultValue={resolveScale(null, image)}
        min={MIN_SCALE}
        max={1}
        step={0.01}
        disabled={disabled}
        readout={PERCENT}
        onChange={(scale) => update({ scale: setting(scale) })}
        onCommit={(scale) => apply({ scale: setting(scale) })}
        field={
          size
            ? {
                id: "output-width",
                sliderName: "Scale",
                input: (
                  <WidthField
                    width={size.width}
                    height={size.height}
                    minWidth={sized(0).width}
                    maxWidth={sized(Infinity).width}
                    disabled={disabled}
                    sized={sized}
                    onCommit={(scale) => apply({ scale })}
                  />
                ),
              }
            : undefined
        }
      />

      <Fold
        title="Tile and print size"
        changed={Number(settings.tile !== "off") + Number(print !== null)}
      >
        <TileControls
          disabled={disabled}
          onChange={(tile) => apply({ tile })}
        />
        <PrintControls />
      </Fold>
    </div>
  );
}

/**
 * Whether the result is a tile that repeats without a seam, and how the
 * image becomes one. Says so when the tile's size moved to fit its pattern.
 */
function TileControls({
  disabled,
  onChange,
}: {
  disabled: boolean;
  onChange: (tile: TileMode) => void;
}) {
  const { source, settings } = useEditorState();
  const size = source ? renderSize(source.pixels, settings) : null;
  const asked = source ? processedSize(source.pixels, settings.scale) : null;
  const fitted =
    size &&
    asked &&
    (size.width !== asked.width || size.height !== asked.height);
  const period = tilePeriod(settings);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-6 items-center gap-1.5">
        <span className="text-label text-fg-muted">Seamless tile</span>
        <InfoTip label="Seamless tile">
          Makes the result a tile that repeats side by side without a seam, for
          fabric, wrapping paper or a background. Repeat is for an image whose
          edges already meet; Mirror lays out four mirrored copies, so any image
          does. Patterns close on the tile, screens turn a little to fit, and
          the canvas shows it repeated.
        </InfoTip>
      </div>
      <Segmented
        label="Seamless tile"
        options={TILES}
        value={settings.tile}
        onChange={onChange}
        disabled={disabled}
      />
      {fitted && (
        <p id="tile-readout" className="text-hint text-fg-muted">
          {size.width} × {size.height} px: whole{" "}
          {TILE_PERIODS[settings.algorithm] === "cell"
            ? "characters"
            : `${period.width} × ${period.height} px patterns`}
          , so they meet at the edges.
        </p>
      )}
    </div>
  );
}

/**
 * The size the image prints at: a width, in the visitor's unit. Exports
 * carry it; the pixels stay as they are.
 */
function PrintControls() {
  const { status, source, settings, print } = useEditorState();
  const { setPrint } = useEditorActions();
  const disabled = status === "empty";
  const size = source ? renderSize(source.pixels, settings) : null;
  const dot = size && print ? pixelMm(size.width, print) : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-6 items-center gap-2">
        <Checkbox
          id="print-size"
          checked={!!print}
          disabled={disabled}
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
              print={print}
              disabled={disabled}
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
              disabled={disabled}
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
              {formatMm(MIN_DOT_MM)} may not hold: lower the output size or
              print larger.
            </p>
          )}
        </>
      )}
    </div>
  );
}

/**
 * What is typed in a number field until it is submitted. A value that
 * changes elsewhere takes its place: in the same field, as a new one would
 * lose the focus of whoever submits with Enter.
 */
function useDraft(value: number) {
  const [draft, setDraft] = useState({ value, text: String(value) });
  if (draft.value !== value) setDraft({ value, text: String(value) });
  return [draft.text, (text: string) => setDraft({ value, text })] as const;
}

/** The print width, typed; the unit beside it. */
function PrintWidthField({
  print,
  disabled,
  onCommit,
}: {
  print: PrintSize;
  disabled: boolean;
  onCommit: (width: number) => void;
}) {
  const [draft, setDraft] = useDraft(print.width);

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
      disabled={disabled}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={submit}
      onKeyDown={(event) => {
        if (event.key === "Enter") submit();
      }}
      aria-describedby="print-readout"
      className="border-input bg-raised text-readout focus-visible:outline-focus h-8 w-20 rounded-md border px-2 text-right outline-none focus-visible:outline-2 disabled:opacity-50"
    />
  );
}

/** The output size in pixels: its width, typed, sets the scale. */
function WidthField({
  width,
  height,
  minWidth,
  maxWidth,
  disabled,
  sized,
  onCommit,
}: {
  width: number;
  height: number;
  minWidth: number;
  maxWidth: number;
  disabled: boolean;
  /** The scale a width asks for, and the width that scale gives. */
  sized: (width: number) => { scale: number | null; width: number };
  onCommit: (scale: number | null) => void;
}) {
  const [draft, setDraft] = useDraft(width);

  function submit() {
    const value = Number.parseInt(draft, 10);
    if (!Number.isFinite(value)) {
      setDraft(String(width));
      return;
    }
    const next = sized(value);
    setDraft(String(next.width));
    if (next.width !== width) onCommit(next.scale);
  }

  return (
    <div className="flex items-center gap-2">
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
        // Above the slider's target, which reaches over this row.
        className="border-input bg-raised text-readout focus-visible:outline-focus relative z-1 h-8 w-20 rounded-md border px-2 text-right outline-none focus-visible:outline-2"
      />
      <span id="output-height" className="text-readout text-fg-muted">
        × {height} px
      </span>
    </div>
  );
}
