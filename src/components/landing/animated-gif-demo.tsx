"use client";

import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { cn } from "@/lib/utils";

export type DemoGif = {
  src: string;
  /** First frame, shown while paused. */
  still: string;
  width: number;
  height: number;
  alt: string;
};

/**
 * Dithered GIFs in a loop: the first across the top at the largest whole
 * scale that fits (2× at most), the others under it at 1×, side by side
 * where they fit. A GIF can't be paused, so pausing swaps each for its
 * first frame. Until the visitor chooses, CSS picks the stills under
 * reduced motion, so the GIFs never flash before hydration.
 */
export function AnimatedGifDemo({
  gifs,
  caption,
}: {
  gifs: DemoGif[];
  caption: ReactNode;
}) {
  const [lead, ...others] = gifs;
  const reducedMotion = usePrefersReducedMotion();
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reducedMotion;

  const image = (
    gif: DemoGif,
    maxScale: number,
    src: string,
    className?: string,
  ) => (
    <Image
      key={src}
      src={src}
      alt={gif.alt}
      width={gif.width}
      height={gif.height}
      unoptimized
      className={cn("crisp-contain flex-none", className)}
      style={
        {
          "--crisp-width": `${gif.width}px`,
          "--crisp-max": `${gif.width * maxScale}px`,
        } as CSSProperties
      }
    />
  );
  const picture = (gif: DemoGif, maxScale: number) =>
    choice === null ? (
      <Fragment key={gif.src}>
        {image(gif, maxScale, gif.src, "motion-reduce:hidden")}
        {image(gif, maxScale, gif.still, "motion-safe:hidden")}
      </Fragment>
    ) : (
      image(gif, maxScale, playing ? gif.src : gif.still)
    );

  return (
    <figure className="bg-well flex flex-col gap-3 rounded-xl p-3">
      <div className="@container flex flex-col items-center gap-3 overflow-hidden">
        {lead && picture(lead, 2)}
        <div className="flex w-full flex-wrap items-center justify-evenly gap-3">
          {others.map((gif) => picture(gif, 1))}
        </div>
      </div>
      <figcaption className="flex items-center gap-3">
        <Button
          variant="quiet"
          size="icon-sm"
          aria-label={playing ? "Pause GIFs" : "Play GIFs"}
          onClick={() => setChoice(!playing)}
        >
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </Button>
        <span className="text-readout text-fg-muted">{caption}</span>
      </figcaption>
    </figure>
  );
}
