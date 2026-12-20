"use client";

import { useCallback, useState, type CSSProperties } from "react";
import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { cn } from "@/lib/utils";

type Picture = {
  src: string;
  /** First frame, shown while an animation is paused. */
  still: string;
  width: number;
  height: number;
};

type View = "dithered" | "original";

const VIEWS = [
  { value: "dithered", label: "Dithered" },
  { value: "original", label: "Original" },
] as const;

/**
 * A work on its page: the largest whole scale that fits the box, up to
 * `maxScale` (below 1× it fits, smoothly), or its original at the same size
 * for comparison. A GIF can't be paused, so pausing swaps it for its first
 * frame; until the visitor chooses, CSS picks the still under reduced motion.
 */
export function WorkViewer({
  result,
  original,
  maxScale,
  animated,
  transparent,
  alt,
  originalAlt,
}: {
  result: Picture;
  original: Picture;
  maxScale: number;
  animated: boolean;
  /** Transparent pixels show the checkerboard. */
  transparent: boolean;
  alt: string;
  originalAlt: string;
}) {
  const [view, setView] = useState<View>("dithered");
  const reducedMotion = usePrefersReducedMotion();
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reducedMotion;
  // The scale it's shown at, once measured: the CSS picks it.
  const [shown, setShown] = useState<number | null>(null);

  const { width, height } = result;
  const measure = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image) return;
      const observer = new ResizeObserver(([entry]) => {
        // The image CSS hides until the visitor chooses has no size.
        if (!entry.contentRect.width) return;
        const scale = entry.contentRect.width / width;
        setShown(scale > 0.995 ? Math.round(scale) : scale);
      });
      observer.observe(image);
      return () => observer.disconnect();
    },
    [width],
  );

  const dithered = view === "dithered";
  const picture = dithered ? result : original;
  // Both at the result's size: the original is scaled to match it.
  const style = {
    "--crisp-width": `${width}px`,
    "--crisp-ratio": width / height,
    "--crisp-max": `${width * maxScale}px`,
  } as CSSProperties;
  const crisp = dithered && (shown === null || shown >= 1);
  const image = (src: string, className?: string) => (
    <Image
      key={src}
      ref={measure}
      src={src}
      alt={dithered ? alt : originalAlt}
      width={picture.width}
      height={picture.height}
      unoptimized
      // The page's main image. An animation's GIF or still: whichever shows.
      loading="eager"
      preload={dithered && !animated}
      className={cn(
        "crisp-fit",
        crisp ? "pixelated" : "image-smooth",
        className,
      )}
      style={style}
    />
  );

  let caption = "The source, at the size of the result";
  if (dithered) {
    caption = `${width} × ${height}`;
    if (shown !== null) {
      caption +=
        shown >= 1
          ? ` · shown ${shown}:1`
          : ` · shown at ${Math.round(shown * 100)}%`;
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        className={cn(
          "h-work @container-size flex items-center justify-center overflow-hidden",
          transparent && dithered ? "bg-checker" : "bg-well",
        )}
      >
        {!animated ? (
          image(picture.src)
        ) : choice === null ? (
          <>
            {image(picture.src, "motion-reduce:hidden")}
            {image(picture.still, "motion-safe:hidden")}
          </>
        ) : (
          image(playing ? picture.src : picture.still)
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Segmented
            label="Show"
            options={VIEWS}
            value={view}
            onChange={setView}
            className="border-line w-auto gap-1 border bg-transparent p-1"
          />
          {animated && (
            <Button
              variant="quiet"
              size="icon"
              aria-label={playing ? "Pause GIF" : "Play GIF"}
              onClick={() => setChoice(!playing)}
            >
              {playing ? (
                <Pause aria-hidden="true" />
              ) : (
                <Play aria-hidden="true" />
              )}
            </Button>
          )}
        </div>
        <p className="text-readout text-fg-muted">{caption}</p>
      </div>
    </div>
  );
}
