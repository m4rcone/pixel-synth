"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SegmentedProps<T extends string> = {
  /** Accessible name of the group. */
  label: string;
  /** A label can hold an icon; give it text too, if only for screen readers. */
  options: readonly { value: T; label: ReactNode; disabled?: boolean }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
};

/** A small set of mutually exclusive toggle buttons. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled = false,
  className,
}: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "bg-sunken inline-flex w-full gap-0.5 rounded-lg p-0.5",
        disabled && "opacity-45",
        className,
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          disabled={disabled || option.disabled}
          onClick={() => option.value !== value && onChange(option.value)}
          className={cn(
            "focus-visible:outline-focus text-ui inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md px-3 font-medium transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-0 disabled:cursor-not-allowed max-sm:px-2",
            option.disabled && !disabled && "opacity-45",
            option.value === value
              ? "bg-raised text-fg-strong shadow-xs"
              : "text-fg-muted hover:text-fg-strong",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
