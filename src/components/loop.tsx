"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { CrispPicture, type Focus } from "@/components/crisp-picture";
import { focusRing } from "@/components/ui/link-styles";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useSiteTexts } from "@/i18n/texts";
import { cn } from "@/lib/utils";

/**
 * An animation with its own pause button. A GIF can't be paused, so pausing
 * swaps it for its first frame; until the visitor chooses, CSS picks the
 * still under reduced motion, so it never flashes before hydration.
 */
export function Loop({
  src,
  still,
  className,
  ...picture
}: {
  src: string;
  /** Its first frame. */
  still: string;
  width: number;
  height: number;
  alt: string;
  focus?: Focus;
  /** The largest scale to show it at, uncropped. */
  whole?: number;
  /** How a whole one is drawn (CrispPicture). */
  rendering?: string;
  /** The box's size. */
  className?: string;
}) {
  const t = useSiteTexts();
  const reducedMotion = usePrefersReducedMotion();
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reducedMotion;
  const Icon = playing ? Pause : Play;

  return (
    <div className="relative">
      {choice === null ? (
        <>
          <CrispPicture
            src={src}
            {...picture}
            className={cn(className, "motion-reduce:hidden")}
          />
          <CrispPicture
            src={still}
            {...picture}
            className={cn(className, "motion-safe:hidden")}
          />
        </>
      ) : (
        <CrispPicture
          src={playing ? src : still}
          {...picture}
          className={className}
        />
      )}
      <button
        type="button"
        onClick={() => setChoice(!playing)}
        aria-label={playing ? t.pauseAnimation : t.playAnimation}
        className={cn(
          "bg-raised text-fg hover:bg-hover absolute right-3 bottom-3 z-10 grid size-9 cursor-pointer place-items-center rounded-full transition-colors",
          focusRing,
        )}
      >
        <Icon aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
