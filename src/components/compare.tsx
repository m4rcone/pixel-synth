"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import { crispFill, type Focus } from "@/components/crisp-picture";
import { useSiteTexts } from "@/i18n/texts";
import { pictureUrl } from "@/lib/picture-url";
import { cn } from "@/lib/utils";

/** How far a press of an arrow moves the divider, in percent. */
const STEP = 4;

/** The editor's own labels in its split view. */
const chip =
  "bg-surface/85 text-section text-fg absolute top-3 px-2 py-1 lg:top-4";

/** A place for the divider, in percent of the picture. */
export const within = (percent: number) => Math.min(100, Math.max(0, percent));

/**
 * A picture beside the one it was made from, split as the editor's Split
 * view: the original left of a divider that a drag, a click or the arrows
 * move. It fills the box `className` gives it, at a whole scale.
 */
export function Compare({
  original,
  result,
  width,
  height,
  focus,
  fine = false,
  start = 50,
  sizes,
  className,
}: {
  original: { src: string; alt: string };
  result: { src: string; alt: string };
  /** The size of the result; the original is shown at the same one. */
  width: number;
  height: number;
  /** The part a crop keeps. */
  focus?: Focus;
  /** Large dots, which a phone can draw at half their size. */
  fine?: boolean;
  /** How much of the original shows at first, in percent. */
  start?: number;
  /** The `sizes` of the original, which the image optimizer serves. */
  sizes: string;
  /** The box's size. */
  className?: string;
}) {
  const t = useSiteTexts().compare;
  const box = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(start);
  const [dragging, setDragging] = useState(false);

  function moveTo(event: PointerEvent) {
    const { left, width } = box.current!.getBoundingClientRect();
    setSplit(within(((event.clientX - left) / width) * 100));
  }

  const picture = cn("crisp-fill", fine && "crisp-fine");
  const style = crispFill({ width, height }, focus);

  return (
    <div
      ref={box}
      // A vertical swipe still scrolls the page: the browser cancels the
      // pointer. A horizontal one moves the divider.
      className={cn(
        "bg-well @container-size relative isolate cursor-ew-resize touch-pan-y overflow-hidden select-none",
        className,
      )}
      onPointerDown={(event) => {
        if (event.button > 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
        // A touch may be the start of a scroll: only its drag counts.
        if (event.pointerType !== "touch") moveTo(event);
      }}
      onPointerMove={(event) => dragging && moveTo(event)}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
    >
      {/* A palette PNG, smaller than anything the optimizer returns. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={pictureUrl(result.src)}
        alt={result.alt}
        width={width}
        height={height}
        fetchPriority="high"
        draggable={false}
        className={picture}
        style={style}
      />
      <span aria-hidden="true" className={cn(chip, "right-3 lg:right-4")}>
        {t.result}
      </span>
      <div
        className="absolute inset-0"
        style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
      >
        <Image
          src={pictureUrl(original.src)}
          alt={original.alt}
          width={width}
          height={height}
          sizes={sizes}
          loading="eager"
          draggable={false}
          className={cn(picture, "image-smooth")}
          style={style}
        />
        <span aria-hidden="true" className={cn(chip, "left-3 lg:left-4")}>
          {t.original}
        </span>
      </div>
      <Divider split={split} onChange={setSplit} />
    </div>
  );
}

/** The line between the two, with the grip the keyboard moves. */
export function Divider({
  split,
  onChange,
}: {
  /** Where it stands, in percent. */
  split: number;
  onChange: (split: number) => void;
}) {
  const t = useSiteTexts().compare;

  function press(event: KeyboardEvent) {
    const to: Record<string, number> = {
      ArrowLeft: split - STEP,
      ArrowDown: split - STEP,
      ArrowRight: split + STEP,
      ArrowUp: split + STEP,
      Home: 0,
      End: 100,
    };
    if (!(event.key in to)) return;
    event.preventDefault();
    onChange(within(to[event.key]));
  }

  return (
    <div
      className="bg-fg/90 pointer-events-none absolute inset-y-0 w-px"
      style={{ left: `${split}%` }}
    >
      <button
        type="button"
        role="slider"
        aria-label={t.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(split)}
        aria-valuetext={t.value(Math.round(split))}
        onKeyDown={press}
        className="focus-visible:outline-focus pointer-events-auto absolute top-1/2 left-1/2 grid size-9 -translate-1/2 cursor-ew-resize place-items-center rounded-full outline-none focus-visible:outline-2"
      >
        <span
          aria-hidden="true"
          className="bg-fg border-surface size-4 rounded-full border-2"
        />
      </button>
    </div>
  );
}
