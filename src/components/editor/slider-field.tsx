"use client";

import { useRef, type ReactNode } from "react";
import { Lock, RotateCcw } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { InfoTip } from "./info-tip";

type SliderFieldProps = {
  id: string;
  label: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  /** Shows the value but keeps the slider fixed (e.g. the highlights bound). */
  locked?: boolean;
  /** Rendered before the slider on the same row (e.g. a color swatch). */
  leading?: ReactNode;
  /** Formats the visible value readout and the slider's aria-valuetext. */
  format?: (value: number) => string;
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
  locked = false,
  leading,
  format = (v) => v.toFixed(2),
  onChange,
  onCommit,
  hint,
  info,
}: SliderFieldProps) {
  const { committed } = useEditorState();
  const { joinSteps } = useEditorActions();
  const isDefault = value === defaultValue;
  const labelId = `${id}-label`;
  // What was set before each of the last two presses: the first click of a
  // double-click on the line has already moved the knob, a step the reset
  // takes the place of.
  const beforePress = useRef([committed, committed]);
  const slot = useRef<HTMLSpanElement>(null);

  const header = (
    <div className="flex h-6 items-center justify-between gap-2">
      <span className="flex min-w-0 items-center gap-1.5">
        <span id={labelId} className="text-label text-fg-muted">
          {label}
        </span>
        {info && <InfoTip label={label}>{info}</InfoTip>}
      </span>
      <div className="-mr-1 flex items-center gap-0.5">
        {!disabled && !locked && !isDefault && (
          <button
            type="button"
            onClick={() => {
              onCommit(defaultValue);
              // The button goes with the change: the knob takes its focus.
              slot.current
                ?.querySelector<HTMLElement>('[role="slider"]')
                ?.focus();
            }}
            aria-label={`Reset ${label.toLowerCase()} to default`}
            // Above the slider's target, which reaches over this row.
            className="text-fg-muted hover:text-fg-strong hover:bg-hover focus-visible:outline-focus relative z-1 grid size-6 place-items-center rounded-md transition-colors focus-visible:outline-2"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
          </button>
        )}
        <output
          htmlFor={id}
          className="text-readout text-fg-muted pr-1 text-right"
        >
          {disabled ? (
            "–"
          ) : locked ? (
            <span className="inline-flex items-center gap-1">
              <Lock className="size-2.5" aria-hidden="true" />
              <span className="sr-only">Locked at</span>
              {format(value)}
            </span>
          ) : (
            format(value)
          )}
        </output>
      </div>
    </div>
  );

  const slider = (
    <Slider
      ref={slot}
      id={id}
      aria-labelledby={labelId}
      aria-valuetext={format(value)}
      value={[value]}
      min={min}
      max={max}
      step={step}
      disabled={disabled || locked}
      onValueChange={([next]) => onChange(next)}
      onValueCommit={([next]) => onCommit(next)}
      onPointerDown={() => {
        beforePress.current = [beforePress.current[1], committed];
      }}
      onDoubleClick={() => {
        if (disabled || locked || isDefault) return;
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
