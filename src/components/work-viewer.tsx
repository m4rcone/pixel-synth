"use client";

import { useCallback, useRef, useState, type CSSProperties } from "react";
import { Pause, Play } from "lucide-react";
import { Divider, within } from "@/components/compare";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useSiteTexts } from "@/i18n/texts";
import { pictureUrl } from "@/lib/picture-url";
import { cn } from "@/lib/utils";

type Picture = {
  src: string;
  /** Its first frame, shown while an animation is paused. */
  still: string;
};

/** The editor's own three. */
const VIEWS = ["original", "split", "result"] as const;
type View = (typeof VIEWS)[number];

/**
 * A work as the editor shows an image: whole on the mat, at the largest
 * whole scale that fits it up to `maxScale` (below 1× it shrinks, smoothly),
 * with the editor's Original, Split and Result under it. A GIF can't be
 * paused, so pausing swaps it for its first frame; until the visitor
 * chooses, CSS picks the still under reduced motion.
 */
export function WorkViewer({
  result,
  original,
  width,
  height,
  maxScale,
  animated,
  transparent,
  alt,
  originalAlt,
}: {
  result: Picture;
  original: Picture;
  /** The size of the result; the original is shown at the same one. */
  width: number;
  height: number;
  maxScale: number;
  animated: boolean;
  /** Transparent pixels show the checkerboard. */
  transparent: boolean;
  alt: string;
  originalAlt: string;
}) {
  const { compare, playAnimation, pauseAnimation } = useSiteTexts();
  const [view, setView] = useState<View>("result");
  const [split, setSplit] = useState(50);
  const [dragging, setDragging] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reducedMotion;
  // The scale it is shown at, once measured: the CSS picks it.
  const [shown, setShown] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const measure = useCallback(
    (picture: HTMLDivElement | null) => {
      box.current = picture;
      if (!picture) return;
      const observer = new ResizeObserver(([entry]) => {
        const scale = entry.contentRect.width / width;
        setShown(scale > 0.995 ? Math.round(scale) : scale);
      });
      observer.observe(picture);
      return () => {
        observer.disconnect();
        box.current = null;
      };
    },
    [width],
  );

  const moveTo = (x: number) => {
    const { left, width } = box.current!.getBoundingClientRect();
    setSplit(within(((x - left) / width) * 100));
  };

  const splitting = view === "split";
  const covered = view === "original" ? 100 : splitting ? split : 0;

  /** A picture or, for an animation, whichever of its two shows. */
  const image = (picture: Picture, text: string, className: string) => {
    const one = (src: string, motion?: string) => (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={src}
        src={pictureUrl(src)}
        alt={text}
        width={width}
        height={height}
        draggable={false}
        className={cn("size-full", className, motion)}
      />
    );
    if (!animated) return one(picture.src);
    if (choice !== null) return one(playing ? picture.src : picture.still);
    return (
      <>
        {one(picture.src, "motion-reduce:hidden")}
        {one(picture.still, "motion-safe:hidden")}
      </>
    );
  };

  return (
    <div className="h-viewer flex flex-col">
      <div className="bg-well @container-size flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        <div
          ref={measure}
          className={cn(
            "crisp-fit relative isolate select-none",
            transparent && "bg-checker",
            splitting && "cursor-ew-resize touch-pan-y",
          )}
          style={
            {
              aspectRatio: `${width} / ${height}`,
              "--crisp-width": `${width}px`,
              "--crisp-ratio": width / height,
              "--crisp-max": `${width * maxScale}px`,
            } as CSSProperties
          }
          onPointerDown={(event) => {
            if (!splitting || event.button > 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            setDragging(true);
            if (event.pointerType !== "touch") moveTo(event.clientX);
          }}
          onPointerMove={(event) => dragging && moveTo(event.clientX)}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
        >
          {image(
            result,
            view === "original" ? "" : alt,
            shown === null || shown >= 1 ? "pixelated" : "image-smooth",
          )}
          {covered > 0 && (
            <div
              className="absolute inset-0"
              style={{ clipPath: `inset(0 ${100 - covered}% 0 0)` }}
            >
              {image(original, originalAlt, "image-smooth")}
            </div>
          )}
          {splitting && <Divider split={split} onChange={setSplit} />}
        </div>
      </div>
      <div className="border-line flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 border-y px-4 py-2 lg:border-b-0">
        <Segmented
          label={compare.views}
          options={VIEWS.map((value) => ({ value, label: compare[value] }))}
          value={view}
          onChange={setView}
          className="w-auto"
        />
        {animated && (
          <Button
            variant="quiet"
            size="icon"
            aria-label={playing ? pauseAnimation : playAnimation}
            onClick={() => setChoice(!playing)}
          >
            {playing ? (
              <Pause aria-hidden="true" />
            ) : (
              <Play aria-hidden="true" />
            )}
          </Button>
        )}
        <p className="text-readout text-fg-muted ml-auto">
          {width} × {height} px
          {shown !== null && (
            <span className="max-sm:hidden">
              {" "}
              {compare.at(
                shown >= 1 ? `${shown}×` : `${Math.round(shown * 100)}%`,
              )}
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
