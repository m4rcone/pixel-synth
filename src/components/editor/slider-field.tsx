"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useEditorTexts } from "@/i18n/texts";
import {
  DECIMALS,
  numberIn,
  typedValue,
  type Readout,
} from "@/lib/editor/readouts";
import { cn } from "@/lib/utils";
import { InfoTip } from "./info-tip";
import { draftOf, TypedValue, type Draft } from "./typed-value";

type SliderFieldProps = {
  id: string;
  label: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  /** Rendered before the slider on the same row (e.g. a color swatch). */
  leading?: ReactNode;
  /**
   * How the value reads, beside the slider and to a screen reader, and what
   * a number typed in its place stands for.
   */
  readout?: Readout;
  /**
   * A field that sets the same value in other units, in the readout's
   * place: the label names it, and the slider takes a name of its own.
   */
  field?: { id: string; input: ReactNode; sliderName: string };
  onChange: (value: number) => void;
  onCommit: (value: number) => void;
  /** Extra line under the slider (e.g. output dimensions). */
  hint?: string;
  /** What the control does, behind an info button beside the label. */
  info?: ReactNode;
};

export function SliderField({
  id,
  label,
  value,
  defaultValue,
  min,
  max,
  step,
  disabled = false,
  leading,
  readout = DECIMALS,
  field,
  onChange,
  onCommit,
  hint,
  info,
}: SliderFieldProps) {
  const { committed } = useEditorState();
  const { joinSteps } = useEditorActions();
  const { controls, panel } = useEditorTexts();
  const isDefault = value === defaultValue;
  const labelId = `${id}-label`;
  const shown = panel.readout(readout.show(value));
  // A value typed over the readout.
  const [draft, setDraft] = useState<Draft | null>(null);
  // What was set before each of the last two presses: the first click of a
  // double-click on the line has already moved the knob, a step the reset
  // takes the place of.
  const beforePress = useRef([committed, committed]);
  const slot = useRef<HTMLSpanElement>(null);
  const focusKnob = () =>
    slot.current?.querySelector<HTMLElement>('[role="slider"]')?.focus();

  /** On the knob, Enter opens the readout as a field, and so does a digit. */
  function openField(event: KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "Enter") setDraft(draftOf(shown, panel.readout));
    else if (/^[\d.,-]$/.test(event.key)) {
      setDraft({ text: event.key, selected: false });
    } else return;
    event.preventDefault();
  }

  const header = (
    <div className="flex min-h-6 items-center justify-between gap-2">
      <span className="flex min-w-0 items-center gap-1.5">
        {field ? (
          <Label htmlFor={field.id} className="text-label text-fg-muted">
            {label}
          </Label>
        ) : (
          <span id={labelId} className="text-label text-fg-muted">
            {label}
          </span>
        )}
        {info && <InfoTip label={label}>{info}</InfoTip>}
      </span>
      <div className={cn("flex items-center gap-0.5", !field && "-mr-1")}>
        {!disabled && !isDefault && (
          <button
            type="button"
            onClick={() => {
              onCommit(defaultValue);
              // The button goes with the change: the knob takes its focus.
              focusKnob();
            }}
            aria-label={controls.reset(label)}
            // Above the slider's target, which reaches over this row.
            className="text-fg-muted hover:text-fg-strong hover:bg-hover focus-visible:outline-focus relative z-1 grid size-6 place-items-center rounded-md transition-colors focus-visible:outline-2"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
          </button>
        )}
        {field ? (
          field.input
        ) : (
          <output
            htmlFor={id}
            className="text-readout text-fg-muted text-right"
          >
            {disabled ? (
              <span className="px-1">–</span>
            ) : (
              <TypedValue
                shown={shown}
                draft={draft}
                onDraft={setDraft}
                onType={(text) => {
                  const typed = typedValue(text, readout, { min, max });
                  if (typed !== null && typed !== value) onCommit(typed);
                }}
                onDone={focusKnob}
                labelledBy={labelId}
                signed={numberIn(readout.show(min))! < 0}
                // The knob opens it from the keyboard: one stop is enough.
                tabIndex={-1}
              />
            )}
          </output>
        )}
      </div>
    </div>
  );

  const slider = (
    <Slider
      ref={slot}
      id={id}
      {...(field
        ? { "aria-label": field.sliderName }
        : { "aria-labelledby": labelId, onKeyDown: openField })}
      aria-valuetext={shown}
      value={[value]}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      onValueChange={([next]) => onChange(next)}
      onValueCommit={([next]) => onCommit(next)}
      onPointerDown={() => {
        beforePress.current = [beforePress.current[1], committed];
      }}
      onDoubleClick={() => {
        if (disabled || isDefault) return;
        onCommit(defaultValue);
        joinSteps(beforePress.current[0]);
      }}
    />
  );

  return (
    <div className="flex flex-col gap-2">
      {leading ? (
        // The leading control (a color swatch) sits beside both the label
        // and the slider, so the field stays two short rows tall.
        <div className="flex items-center gap-3">
          {leading}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {header}
            {slider}
          </div>
        </div>
      ) : (
        <>
          {header}
          {slider}
        </>
      )}
      {hint && (
        <span className="text-fg-muted text-readout text-center">{hint}</span>
      )}
    </div>
  );
}
