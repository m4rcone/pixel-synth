"use client";

import { Info } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { focusRing } from "@/components/ui/link-styles";
import { useEditorTexts } from "@/i18n/texts";
import { cn } from "@/lib/utils";

/**
 * A control's explanation, behind a small button beside its label (a
 * toggletip): it opens on click, tap or Enter, so it works on touch screens
 * too. Controls that need it to be understood still describe themselves.
 */
export function InfoTip({
  label,
  children,
}: {
  /** What it explains, as the label shows it. */
  label: string;
  children: React.ReactNode;
}) {
  const { controls } = useEditorTexts();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={controls.about(label)}
          className={cn(
            // Above a slider's target, which reaches over the row before it.
            "text-fg-muted hover:text-fg-strong relative z-1 grid size-5 shrink-0 place-items-center rounded-full transition-colors",
            focusRing,
          )}
        >
          <Info className="size-3.5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        aria-label={label}
        className="text-hint w-64 p-3"
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
