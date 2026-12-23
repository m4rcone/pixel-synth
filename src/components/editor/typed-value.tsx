"use client";

import { useLayoutEffect, useRef } from "react";
import { useEditorTexts } from "@/i18n/texts";
import { numberIn } from "@/lib/editor/readouts";
import { cn } from "@/lib/utils";

/** What is being typed over a value. */
export type Draft = {
  text: string;
  /** Opens selected, to be typed over; otherwise typing goes on after it. */
  selected: boolean;
};

/**
 * A field open on the number a value shows; `write` gives it the decimal
 * sign of the page's language.
 */
export const draftOf = (
  shown: string,
  write: (number: string) => string,
): Draft => ({ text: write(String(numberIn(shown) ?? "")), selected: true });

type TypedValueProps = {
  /** The value, as it reads: "55%". */
  shown: string;
  /** What is being typed over it; null at rest. */
  draft: Draft | null;
  onDraft: (draft: Draft | null) => void;
  /** Takes what was typed: with Enter, or by leaving the field. */
  onType: (text: string) => void;
  /** After Enter or Escape, where the focus has no field to stay in. */
  onDone: () => void;
  /** Id of the element that names the value. */
  labelledBy: string;
  /** Whether values go below zero: a phone's number pad has no minus. */
  signed?: boolean;
  /** -1 where another control opens the field from the keyboard. */
  tabIndex?: number;
};

/**
 * A value that can be typed over: pressed, it becomes a field. Enter, or
 * leaving the field, keeps what is typed; Escape keeps the value there was.
 */
export function TypedValue({
  shown,
  draft,
  tabIndex,
  ...props
}: TypedValueProps) {
  const { controls, panel } = useEditorTexts();
  if (draft) return <ValueInput draft={draft} {...props} />;
  return (
    <button
      type="button"
      tabIndex={tabIndex}
      title={controls.type}
      onClick={() => props.onDraft(draftOf(shown, panel.readout))}
      // Above the slider's target, which reaches over this row.
      className="hover:text-fg-strong hover:bg-hover focus-visible:outline-focus relative z-1 h-6 cursor-text rounded-md px-1 transition-colors focus-visible:outline-2"
    >
      {shown}
    </button>
  );
}

function ValueInput({
  draft,
  onDraft,
  onType,
  onDone,
  labelledBy,
  signed = false,
}: Omit<TypedValueProps, "shown" | "draft" | "tabIndex"> & { draft: Draft }) {
  const input = useRef<HTMLInputElement>(null);
  const opened = useRef(draft);
  // It has had its answer: leaving the field asks for nothing more.
  const closed = useRef(false);

  useLayoutEffect(() => {
    const { text, selected } = opened.current;
    input.current!.focus();
    input.current!.setSelectionRange(selected ? 0 : text.length, text.length);
  }, []);

  const close = (keep: boolean) => {
    if (closed.current) return;
    closed.current = true;
    if (keep) onType(draft.text);
    onDraft(null);
  };

  return (
    <input
      ref={input}
      type="text"
      inputMode={signed ? "text" : "decimal"}
      aria-labelledby={labelledBy}
      autoComplete="off"
      value={draft.text}
      onChange={(event) => onDraft({ ...draft, text: event.target.value })}
      onBlur={() => close(true)}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        close(event.key === "Enter");
        onDone();
      }}
      className={cn(
        "border-input bg-raised text-readout text-fg focus-visible:outline-focus relative z-1 h-6 w-16 rounded-md border px-1 text-right outline-none focus-visible:outline-2",
        // Under 16 px, iOS zooms the page in on a field.
        "pointer-coarse:text-base",
      )}
    />
  );
}
