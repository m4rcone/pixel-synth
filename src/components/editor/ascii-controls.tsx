"use client";

import { useRef, useState } from "react";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useOptionPreview } from "@/hooks/use-option-preview";
import { multipleOf, WHOLE } from "@/lib/editor/readouts";
import {
  ASCII_CELL,
  ASCII_LIMITS,
  asciiCharacters,
  characterCount,
  DEFAULT_SETTINGS,
  renderSize,
  type AsciiSet,
  type AsciiSettings,
} from "@/lib/editor/settings";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SliderField } from "./slider-field";

/** Each set, with a taste of its characters beside the name. */
const SETS: { value: AsciiSet; label: string; sample: string }[] = [
  { value: "standard", label: "Standard", sample: ".-:+=*%@#" },
  { value: "detailed", label: "Detailed", sample: "95 characters" },
  { value: "blocks", label: "Blocks", sample: "░▒▓█" },
  { value: "digits", label: "Digits", sample: "0–9" },
  { value: "custom", label: "Custom", sample: "yours" },
  { value: "text", label: "Your text", sample: "in order" },
];
/** A character size reads as the height of its cells. */
const HEIGHT = multipleOf(ASCII_CELL.height);
const isSet = (value: string): value is AsciiSet =>
  SETS.some((set) => set.value === value);

const TONES = [
  { value: "light" as const, label: "Light on dark" },
  { value: "dark" as const, label: "Dark on light" },
];

const field =
  "border-input bg-raised text-fg placeholder:text-fg-muted focus-visible:outline-focus text-ui h-9 w-full rounded-lg border px-3 font-mono outline-none focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50";

/**
 * The characters of the ASCII algorithms: the set, what the visitor types
 * for their own, the size and, for Edge ASCII, how much it traces.
 */
export function AsciiControls({ outline }: { outline: boolean }) {
  const { status, source, settings } = useEditorState();
  const { update, commit } = useEditorActions();
  const disabled = status === "empty";
  // Before an image loads, settings are stored and rendered on arrival.
  const apply = status === "ready" ? commit : update;
  const { ascii } = settings;
  const { list, content, option } = useOptionPreview();
  const set = (change: typeof update, patch: Partial<AsciiSettings>) =>
    change(({ ascii }) => ({ ascii: { ...ascii, ...patch } }));
  const size = source && renderSize(source.pixels, settings);
  const grid = size && characterCount(size.width, size.height, ascii.size);

  return (
    <>
      <div className="flex flex-col gap-2">
        <Label htmlFor="ascii-set" className="text-label text-fg-muted">
          Character set
        </Label>
        <Select
          {...list}
          value={ascii.set}
          onValueChange={(value) => {
            if (isSet(value)) set(apply, { set: value });
          }}
          disabled={disabled}
        >
          <SelectTrigger id="ascii-set" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent {...content}>
            {SETS.map(({ value, label, sample }) => (
              <SelectItem
                key={value}
                value={value}
                aside={sample}
                {...option(({ ascii }) => ({
                  ascii: { ...ascii, set: value },
                }))}
              >
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {ascii.set === "custom" && (
        <TypedField
          id="ascii-custom"
          label="Your characters"
          hint={
            outline
              ? "Sorted from lightest to heaviest. Leave it empty for the edges alone."
              : "Sorted from lightest to heaviest."
          }
          value={ascii.custom}
          max={ASCII_LIMITS.custom}
          spaces={false}
          disabled={disabled}
          onChange={(custom) => set(update, { custom })}
          onCommit={(custom) => set(apply, { custom })}
        />
      )}
      {ascii.set === "text" && (
        <TypedField
          id="ascii-text"
          label="Your text"
          hint="Repeats across the image, bolder where the tone is fuller."
          value={ascii.text}
          max={ASCII_LIMITS.text}
          spaces
          disabled={disabled}
          onChange={(text) => set(update, { text })}
          onCommit={(text) => set(apply, { text })}
        />
      )}

      <SliderField
        id="ascii-size"
        label="Character size"
        value={ascii.size}
        defaultValue={DEFAULT_SETTINGS.ascii.size}
        min={ASCII_LIMITS.size.min}
        max={ASCII_LIMITS.size.max}
        step={1}
        disabled={disabled}
        readout={HEIGHT}
        onChange={(size) => set(update, { size })}
        onCommit={(size) => set(apply, { size })}
        hint={grid ? `${grid.columns} × ${grid.rows} characters` : undefined}
      />

      {outline && (
        <SliderField
          id="ascii-edges"
          label="Edges"
          value={ascii.edges}
          defaultValue={DEFAULT_SETTINGS.ascii.edges}
          min={ASCII_LIMITS.edges.min}
          max={ASCII_LIMITS.edges.max}
          step={1}
          disabled={disabled}
          readout={WHOLE}
          onChange={(edges) => set(update, { edges })}
          onCommit={(edges) => set(apply, { edges })}
          info="How faint an edge can be and still get a line character. Low traces only the hardest contours."
        />
      )}

      {settings.color.mode === "palette" && (
        <div className="flex flex-col gap-2">
          <span className="text-label text-fg-muted">Characters</span>
          <Segmented
            label="Characters"
            options={TONES}
            value={ascii.dark ? "dark" : "light"}
            onChange={(tone) => set(apply, { dark: tone === "dark" })}
            disabled={disabled}
          />
        </div>
      )}
    </>
  );
}

/**
 * A line of characters the visitor types: the image follows every key, and
 * the change is kept (one step of history) when the field is left or Enter
 * is pressed.
 */
function TypedField({
  id,
  label,
  hint,
  value,
  max,
  spaces,
  disabled,
  onChange,
  onCommit,
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
  max: number;
  /** Whether spaces stay (a text) or only one does (a set). */
  spaces: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
  onCommit: (value: string) => void;
}) {
  // Typed since the last time it was kept.
  const changed = useRef(false);
  // An accent waits in the field for its letter (as on a Mac's keyboard), or
  // would be dropped before it came.
  const [waiting, setWaiting] = useState<string | null>(null);
  const type = (typed: string) => {
    changed.current = true;
    onChange(asciiCharacters(typed, max, spaces));
  };
  const keep = () => {
    if (!changed.current) return;
    changed.current = false;
    onCommit(value);
  };

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-label text-fg-muted">
        {label}
      </Label>
      <input
        id={id}
        type="text"
        value={waiting ?? value}
        maxLength={max}
        disabled={disabled}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        aria-describedby={`${id}-hint`}
        onChange={({ target, nativeEvent }) => {
          if ((nativeEvent as InputEvent).isComposing) setWaiting(target.value);
          else type(target.value);
        }}
        onCompositionEnd={({ currentTarget }) => {
          setWaiting(null);
          type(currentTarget.value);
        }}
        onBlur={keep}
        onKeyDown={(event) => {
          if (event.key === "Enter") keep();
        }}
        className={field}
      />
      <p id={`${id}-hint`} className="text-fg-muted text-hint">
        {hint}
      </p>
    </div>
  );
}
