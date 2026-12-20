"use client";

import {
  useCallback,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import Image from "next/image";
import { ChevronsLeftRight } from "lucide-react";
import { cn } from "@/lib/utils";

type CompareSliderProps = {
  before: { src: string; alt: string };
  after: { src: string; alt: string };
  /** Size of both images; the frame takes their aspect ratio. */
  width: number;
  height: number;
  /** `sizes` of the (optimized) "before" image. */
  beforeSizes: string;
  /** Extra classes for the "after" image (e.g. to change its scaling). */
  afterClassName?: string;
  /**
   * Drawn over the "after" image, under the "before" one: a canvas holding a
   * newer render of it, which fills the frame itself.
   */
  afterOverlay?: ReactNode;
  /** Initial share of the "before" image shown, in percent. */
  initial?: number;
  /**
   * Draw both images at 1× or 2×, the smallest that covers the frame,
   * centered and cropped, instead of fitting them: every pixel stays the
   * same size.
   */
  crisp?: boolean;
  /** Names in the top corners, each cut by the divider with its image. */
  labels?: { before: ReactNode; after: ReactNode };
  /** A small square grip (the landing's instrument) or a round handle. */
  grip?: "square" | "round";
  /** Pointer position over the images as fractions (0–1), null when it leaves. */
  onPointerPosition?: (point: { x: number; y: number } | null) => void;
};

/**
 * Before/after comparison of two same-size images. The divider is a
 * keyboard-operable slider; the "after" image is drawn pixelated because it
 * is a dither render being upscaled.
 */
export function CompareSlider({
  before,
  after,
  width,
  height,
  beforeSizes,
  afterClassName,
  afterOverlay,
  initial = 50,
  crisp = false,
  labels,
  grip = "square",
  onPointerPosition,
}: CompareSliderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [reveal, setReveal] = useState(initial);
  const [dragging, setDragging] = useState(false);

  const setFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setReveal(
      Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)),
    );
  }, []);

  const imageClass = crisp
    ? "crisp-cover"
    : "absolute inset-0 size-full object-cover";
  const round = grip === "round";

  return (
    <div
      ref={containerRef}
      // Vertical swipes keep scrolling the page (the browser cancels the
      // pointer); horizontal ones move the divider.
      className={cn(
        "bg-well relative isolate w-full cursor-ew-resize touch-pan-y overflow-hidden select-none",
        crisp && "@container",
      )}
      style={
        {
          aspectRatio: `${width} / ${height}`,
          ...(crisp && {
            "--crisp-width": `${width}px`,
            "--crisp-max": `${width * 2}px`,
          }),
        } as CSSProperties
      }
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        // A touch may be the start of a scroll: only a drag moves the divider.
        if (e.pointerType !== "touch") setFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (dragging) setFromClientX(e.clientX);
        if (onPointerPosition) {
          const rect = e.currentTarget.getBoundingClientRect();
          onPointerPosition({
            x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
            y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
          });
        }
      }}
      onPointerLeave={() => onPointerPosition?.(null)}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
    >
      <Image
        src={after.src}
        alt={after.alt}
        width={width}
        height={height}
        unoptimized
        priority
        draggable={false}
        className={cn("pixelated", imageClass, afterClassName)}
      />
      {afterOverlay}
      {labels && (
        <div
          className="absolute inset-0"
          style={{ clipPath: `inset(0 0 0 ${reveal}%)` }}
        >
          <Label className="bg-fg text-on-primary right-3">
            {labels.after}
          </Label>
        </div>
      )}
      <div
        className="absolute inset-0"
        style={{ clipPath: `inset(0 ${100 - reveal}% 0 0)` }}
      >
        <Image
          src={before.src}
          alt={before.alt}
          width={width}
          height={height}
          // Continuous-tone PNG: served as WebP (≈ 3 KB instead of 112 KB).
          sizes={beforeSizes}
          quality={95}
          priority
          draggable={false}
          className={imageClass}
        />
        {labels && (
          <Label className="bg-surface text-fg left-3">{labels.before}</Label>
        )}
      </div>

      {/* The divider and its grip. `isolate` on the frame keeps both under
          the sticky header. */}
      <div
        className={cn(
          "pointer-events-none absolute inset-y-0 z-10",
          round ? "bg-surface w-0.5 -translate-x-1/2" : "bg-fg/90 w-px",
        )}
        style={{ left: `${reveal}%` }}
      >
        <button
          type="button"
          role="slider"
          aria-label="Before and after divider"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(reveal)}
          aria-valuetext={`${Math.round(reveal)}% of the original shown`}
          onKeyDown={(e) => {
            const moves: Record<string, (r: number) => number> = {
              ArrowLeft: (r) => r - 4,
              ArrowDown: (r) => r - 4,
              ArrowRight: (r) => r + 4,
              ArrowUp: (r) => r + 4,
              Home: () => 0,
              End: () => 100,
            };
            const move = moves[e.key];
            if (!move) return;
            e.preventDefault();
            setReveal((r) => Math.min(100, Math.max(0, move(r))));
          }}
          className={cn(
            "focus-visible:ring-focus pointer-events-auto absolute top-1/2 left-1/2 grid -translate-x-1/2 -translate-y-1/2 cursor-ew-resize place-items-center focus-visible:ring-2 focus-visible:outline-none",
            // A 36 px handle; or a 12 px grip in a 24 px target (WCAG 2.5.8),
            // dark with a paper edge, so it shows on black and white pixels.
            round
              ? "bg-surface text-fg shadow-panel size-9 rounded-full"
              : "size-6",
          )}
        >
          {round ? (
            <ChevronsLeftRight aria-hidden="true" className="size-4" />
          ) : (
            <span
              aria-hidden="true"
              className="bg-surface border-fg size-3 border"
            />
          )}
        </button>
      </div>
    </div>
  );
}

/** A name over one side; the alt texts already say it, so it is hidden. */
function Label({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        // Inline content, so the spaces between its parts stay.
        "text-readout absolute top-3 h-6 rounded-full px-2.5 leading-6 whitespace-nowrap",
        className,
      )}
    >
      {children}
    </span>
  );
}
