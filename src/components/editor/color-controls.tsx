"use client";

import { Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { useDebouncedCallback } from "use-debounce";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useOptionPreview } from "@/hooks/use-option-preview";
import { WHOLE } from "@/lib/editor/readouts";
import { DEFAULT_SETTINGS, type ColorSettings } from "@/lib/editor/settings";
import {
  DYNAMIC_PALETTES,
  defaultMatch,
  getPalettePreset,
  isPaletteId,
  type PaletteId,
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  PALETTE_GROUPS,
  PALETTE_PRESETS,
  type PaletteMatch,
} from "@/lib/palettes";
import { Button } from "@/components/ui/button";
import { ColorInput } from "@/components/ui/color-input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CmykControls, RgbControls } from "./cmyk-controls";
import { Fold } from "./fold";
import { InfoTip } from "./info-tip";
import { KnockoutControls } from "./knockout-controls";
import { MisregisterControls } from "./misregister-controls";
import { PaletteImport } from "./palette-import";
import { SliderField } from "./slider-field";
import { ToneControls } from "./tone-controls";

const MODES = [
  { value: "mono", label: "1-bit" },
  { value: "palette", label: "Palette" },
  { value: "cmyk", label: "CMYK" },
  { value: "rgb", label: "RGB" },
] as const;

const MATCHES = [
  { value: "color", label: "Color" },
  { value: "brightness", label: "Brightness" },
] as const;

const MATCH_HINTS: Record<PaletteMatch, string> = {
  color: "Each pixel takes the closest palette color. Best for many hues.",
  brightness:
    "Image brightness runs through the palette from darkest to lightest. Best for single-hue palettes.",
};

const PALETTE_OPTIONS = PALETTE_GROUPS.map((group) => ({
  group,
  items: [
    ...PALETTE_PRESETS.filter((p) => p.group === group).map((p) => ({
      id: p.id,
      name: p.name,
      colors: p.colors as readonly string[],
    })),
    ...DYNAMIC_PALETTES.filter((p) => p.group === group).map((p) => ({
      id: p.id,
      name: p.name,
      colors: [] as readonly string[],
    })),
  ],
}));

/**
 * The Color section: monochrome (1-bit + tone mapping), dither to a palette,
 * CMYK process inks or RGB lights; with more than one ink, how far off
 * register they print; and a color to leave out of the print.
 */
export function ColorControls() {
  const { status, settings } = useEditorState();
  const { update, commit } = useEditorActions();
  const disabled = status === "empty";
  const apply = status === "ready" ? commit : update;
  const setColor = (patch: Partial<ColorSettings>) =>
    apply(({ color }) => ({ color: { ...color, ...patch } }));

  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label="Color mode"
        options={MODES}
        value={settings.color.mode}
        onChange={(mode) => setColor({ mode })}
        disabled={disabled}
      />
      {settings.color.mode === "mono" ? (
        <ToneControls />
      ) : settings.color.mode === "cmyk" ? (
        <CmykControls />
      ) : settings.color.mode === "rgb" ? (
        <RgbControls />
      ) : (
        <PaletteControls disabled={disabled} setColor={setColor} />
      )}
      <MisregisterControls />
      <Fold
        title="More options"
        about="color"
        changed={Number(settings.knockout.enabled)}
      >
        <KnockoutControls />
      </Fold>
    </div>
  );
}

function PaletteControls({
  disabled,
  setColor,
}: {
  disabled: boolean;
  setColor: (patch: Partial<ColorSettings>) => void;
}) {
  const { status, settings, resultPalette } = useEditorState();
  const { update, commit } = useEditorActions();
  const { color } = settings;
  const { list, content, option } = useOptionPreview();
  const pick = (id: PaletteId) => ({ palette: id, match: defaultMatch(id) });
  // Announces the last import; cleared once the colors are edited.
  const [imported, setImported] = useState("");
  // Extract and Edit go once pressed: the focus moves to the palette they
  // set, just before the controls that come with it.
  const select = useRef<HTMLButtonElement>(null);

  // Colors to show: the preset, the custom list, or what the last render
  // extracted from the image.
  const shown =
    color.palette === "custom"
      ? color.custom
      : color.palette === "extracted"
        ? (resultPalette ?? [])
        : [...(getPalettePreset(color.palette)?.colors ?? [])];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="palette" className="text-label text-fg-muted">
          Palette
        </Label>
        <Select
          {...list}
          value={color.palette}
          onValueChange={(id) => {
            if (!isPaletteId(id)) return;
            setImported("");
            setColor(pick(id));
          }}
          disabled={disabled}
        >
          <SelectTrigger ref={select} id="palette" className="w-full">
            <SelectValue placeholder="Choose a palette" />
          </SelectTrigger>
          <SelectContent {...content}>
            {PALETTE_OPTIONS.map(({ group, items }) => (
              <SelectGroup key={group}>
                <SelectLabel>{group}</SelectLabel>
                {items.map((item) => (
                  <SelectItem
                    key={item.id}
                    value={item.id}
                    // The one chosen stays as it is: choosing it again
                    // changes nothing, not even how it is matched.
                    {...option(({ color }) => ({
                      color:
                        color.palette === item.id
                          ? color
                          : { ...color, ...pick(item.id) },
                    }))}
                  >
                    <span className="flex w-full items-center justify-between gap-3">
                      {item.name}
                      {item.colors.length > 0 && (
                        <SwatchStrip colors={item.colors} className="w-16" />
                      )}
                    </span>
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
        {shown.length > 0 ? (
          <div className="flex flex-col gap-1">
            <SwatchStrip colors={shown} />
            <span className="text-readout text-fg-muted">
              {shown.length} {shown.length === 1 ? "color" : "colors"}
            </span>
          </div>
        ) : (
          <span className="text-fg-muted text-hint">
            Colors appear after the next render.
          </span>
        )}
      </div>

      {color.palette === "extracted" && (
        <SliderField
          id="extract-count"
          label="Colors"
          value={color.extractCount}
          defaultValue={DEFAULT_SETTINGS.color.extractCount}
          min={MIN_PALETTE_COLORS}
          max={MAX_PALETTE_COLORS}
          step={1}
          disabled={disabled}
          readout={WHOLE}
          onChange={(extractCount) =>
            update(({ color }) => ({ color: { ...color, extractCount } }))
          }
          onCommit={(extractCount) => setColor({ extractCount })}
        />
      )}

      {color.palette === "custom" && (
        <CustomPaletteEditor
          colors={color.custom}
          disabled={disabled}
          onChange={(custom) => {
            setImported("");
            update(({ color }) => ({ color: { ...color, custom } }));
          }}
          onCommit={(custom) => {
            setImported("");
            setColor({ custom });
          }}
          render={status === "ready" ? () => commit() : undefined}
        />
      )}

      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-label text-fg-muted">Match by</span>
          <InfoTip label="Match by">
            <span className="flex flex-col gap-2">
              <span>
                <strong className="font-semibold">Color:</strong>{" "}
                {MATCH_HINTS.color}
              </span>
              <span>
                <strong className="font-semibold">Brightness:</strong>{" "}
                {MATCH_HINTS.brightness}
              </span>
            </span>
          </InfoTip>
        </div>
        <Segmented
          label="Match by"
          options={MATCHES}
          value={color.match}
          onChange={(match) => setColor({ match })}
          disabled={disabled}
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          {color.palette !== "extracted" && (
            <Button
              variant="quiet"
              size="sm"
              disabled={disabled}
              onClick={() => {
                setImported("");
                setColor({ palette: "extracted", match: "color" });
                select.current?.focus({ preventScroll: true });
              }}
            >
              Extract from image
            </Button>
          )}
          {color.palette !== "custom" && (
            <Button
              variant="quiet"
              size="sm"
              disabled={disabled || shown.length < MIN_PALETTE_COLORS}
              onClick={() => {
                setColor({
                  palette: "custom",
                  custom: shown.slice(0, MAX_PALETTE_COLORS),
                });
                select.current?.focus({ preventScroll: true });
              }}
            >
              Edit colors
            </Button>
          )}
          <PaletteImport
            disabled={disabled}
            onImport={({ colors, name, found }) => {
              setColor({
                palette: "custom",
                custom: colors,
                match: defaultMatch("custom"),
              });
              setImported(
                `Imported ${colors.length} colors${name ? ` from ${name}` : ""}.` +
                  (found > colors.length
                    ? ` Kept the first ${colors.length} of ${found}.`
                    : ""),
              );
            }}
          />
        </div>
        {/* Always rendered, so screen readers track it before a message. */}
        <p role="status" className="text-fg-muted text-hint">
          {imported}
        </p>
      </div>
    </div>
  );
}

function CustomPaletteEditor({
  colors,
  disabled,
  onChange,
  onCommit,
  render,
}: {
  colors: string[];
  disabled: boolean;
  onChange: (colors: string[]) => void;
  onCommit: (colors: string[]) => void;
  /** Re-render after a color picker settles (only when already dithered). */
  render?: () => void;
}) {
  // Native color pickers fire continuously; render once they settle.
  // Flushed on unmount: a pending render must not be dropped.
  const settle = useDebouncedCallback(() => render?.(), 150, {
    flushOnExit: true,
  });
  const list = useRef<HTMLUListElement>(null);
  /** For a button that goes with its own change, once it is in. */
  const focusColor = (index: number) =>
    requestAnimationFrame(() =>
      list.current?.querySelectorAll("input")[index]?.focus(),
    );

  return (
    <fieldset className="flex flex-col gap-2" disabled={disabled}>
      <legend className="text-label text-fg-muted mb-2">Custom colors</legend>
      <ul ref={list} className="flex flex-wrap gap-2">
        {colors.map((color, index) => (
          <li key={index} className="group relative">
            <label className="sr-only" htmlFor={`custom-color-${index}`}>
              Color {index + 1}
            </label>
            <ColorInput
              id={`custom-color-${index}`}
              value={color}
              onChange={(event) => {
                const next = [...colors];
                next[index] = event.target.value;
                onChange(next);
                settle();
              }}
            />
            {colors.length > MIN_PALETTE_COLORS && (
              <button
                type="button"
                onClick={() => {
                  const rest = colors.filter((_, i) => i !== index);
                  onCommit(rest);
                  // The next color takes over the button, but for the last
                  // one, or at the fewest colors, which have none.
                  if (
                    index === rest.length ||
                    rest.length <= MIN_PALETTE_COLORS
                  )
                    focusColor(Math.min(index, rest.length - 1));
                }}
                aria-label={`Remove color ${index + 1}`}
                // 20px, with a 24px hit area (WCAG 2.5.8); always shown on
                // touch screens, where there is no hover to reveal it.
                className="bg-raised border-input text-fg-muted hover:text-fg-strong focus-visible:ring-focus absolute -top-2 -right-2 grid size-5 place-items-center border opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 before:absolute before:-inset-0.5 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:outline-none pointer-coarse:opacity-100"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
        {colors.length < MAX_PALETTE_COLORS && (
          <li>
            <button
              type="button"
              onClick={() => {
                onCommit([...colors, colors.at(-1) ?? "#ffffff"]);
                if (colors.length + 1 >= MAX_PALETTE_COLORS)
                  focusColor(colors.length);
              }}
              aria-label="Add color"
              className="border-input text-fg-muted hover:text-fg-strong hover:border-fg-muted focus-visible:ring-focus grid size-8 place-items-center rounded-md border border-dashed transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </li>
        )}
      </ul>
      <p className="text-fg-muted text-hint">
        Saved in this browser. {MIN_PALETTE_COLORS}–{MAX_PALETTE_COLORS} colors.
      </p>
    </fieldset>
  );
}

function SwatchStrip({
  colors,
  className,
}: {
  colors: readonly string[];
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inset-ring-line-strong flex h-3.5 overflow-hidden inset-ring",
        className ?? "w-full",
      )}
    >
      {colors.map((color, index) => (
        <span key={index} className="flex-1" style={{ background: color }} />
      ))}
    </span>
  );
}
