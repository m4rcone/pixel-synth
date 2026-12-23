import type { ComponentProps } from "react";
import { focusRing } from "@/components/ui/link-styles";
import { cn } from "@/lib/utils";

/** A pill that is on or off: a filter of a library page, a look. */
export function Chip({
  pressed,
  className,
  ...props
}: ComponentProps<"button"> & { pressed: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        "text-label flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 whitespace-nowrap transition-colors disabled:opacity-40",
        // The pressed chip is a scrap of the light slab: ink on paper.
        pressed
          ? "inverse border-transparent"
          : "border-line enabled:hover:border-fg",
        focusRing,
        className,
      )}
      {...props}
    />
  );
}
