"use client";

import type { ChangeEvent } from "react";
import { LoaderCircle, Lock, Play, Upload } from "lucide-react";
import { useEditorState } from "@/contexts/editor-context";
import {
  MAX_IMAGE_SIZE,
  SUPPORTED_FORMATS_SHORT,
  SUPPORTED_IMAGE_TYPES,
} from "@/lib/editor/load-image";
import { ANIMATED_SAMPLE, SAMPLE_IMAGE, SAMPLE_THUMB } from "@/lib/samples";
import { cn } from "@/lib/utils";
import { useCommandKey } from "@/hooks/use-command-key";
import { useImageDrop, useOpenOwnImage } from "@/hooks/use-image-drop";
import { useLoadSample } from "@/hooks/use-load-sample";
import { buttonVariants } from "@/components/ui/button";
import { focusRing } from "@/components/ui/link-styles";

export function ImageDropzone() {
  const { opening } = useEditorState();
  const { isDragging, handlers } = useImageDrop();
  const openFile = useOpenOwnImage();
  const { loadSample, loading: loadingSample } = useLoadSample();
  const command = useCommandKey();

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void openFile(file, "upload");
  }

  // Unavailable while a sample loads, but never `disabled`: a focused
  // button that turns disabled drops focus to the page.
  const sampleBusy = loadingSample !== null;
  // The user's own image (an upload, paste or drop) is being read.
  const openingOwn = opening && !sampleBusy;

  return (
    // The whole well takes drops, inside a dashed frame.
    <div
      {...handlers}
      className={cn(
        "relative flex min-h-140 items-center justify-center px-6 pt-12 pb-28 transition-colors sm:pb-24 lg:h-full",
        isDragging && "bg-raised/60",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-3 rounded-xl border border-dashed transition-colors sm:inset-4",
          isDragging ? "border-fg" : "border-line-strong",
        )}
      />

      <div className="relative flex w-full max-w-xl flex-col items-center text-center">
        <DitheredPicture
          className={cn(
            "h-12 w-16 transition-colors",
            isDragging ? "text-fg-strong" : "text-fg",
          )}
        />
        <p
          id="dropzone-title"
          className="font-display text-title mt-7 text-balance"
        >
          Drop an image
        </p>
        <p className="text-fg-muted mt-3 text-balance">
          or paste one from the clipboard. It never leaves this browser.
        </p>

        <div className="mt-7 flex items-center gap-4">
          {/* The label is the visible button; the input inside it takes
              focus, so keyboard users get the same control. */}
          <label
            className={cn(
              buttonVariants({ size: "lg" }),
              "has-focus-visible:outline-focus cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-solid",
            )}
          >
            {openingOwn ? (
              // Announced by the page's live region.
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <Upload aria-hidden="true" />
            )}
            {openingOwn && <span aria-hidden="true">Opening image…</span>}
            <span id="dropzone-choose" className={cn(openingOwn && "sr-only")}>
              Choose image
            </span>
            <input
              id="image-upload"
              type="file"
              accept={SUPPORTED_IMAGE_TYPES.join(",")}
              aria-labelledby="dropzone-title dropzone-choose"
              aria-describedby="image-upload-description image-upload-limit image-upload-privacy"
              aria-keyshortcuts="Meta+O Control+O"
              onChange={handleChange}
              className="sr-only"
            />
          </label>
          {command && (
            // The same keys the help lists; for pointer-free hands.
            <p
              aria-hidden="true"
              className="text-readout text-fg-subtle flex items-center gap-2 max-sm:hidden"
            >
              <kbd>{command}O</kbd>
              <span>·</span>
              <kbd>{command}V</kbd>
            </p>
          )}
        </div>

        <p id="dropzone-samples" className="text-eyebrow text-fg-subtle mt-14">
          No image handy? Try one
        </p>
        <ul
          aria-labelledby="dropzone-samples"
          className="mt-4 grid w-full gap-3 sm:grid-cols-2"
        >
          <li>
            <SampleCard
              title="Synthwave sunset"
              meta={`PNG · ${SAMPLE_IMAGE.width} × ${SAMPLE_IMAGE.height}`}
              loading={loadingSample === "still"}
              busy={sampleBusy}
              onClick={() => loadSample("still")}
            />
          </li>
          <li>
            <SampleCard
              title="Animated sample"
              meta={`GIF · ${ANIMATED_SAMPLE.frames} frames`}
              animated
              loading={loadingSample === "animated"}
              busy={sampleBusy}
              onClick={() => loadSample("animated")}
            />
          </li>
        </ul>
      </div>

      {/* Readouts along the bottom of the frame: formats, size limit and
          privacy. */}
      <div className="text-readout text-fg-subtle absolute inset-x-8 bottom-8 flex flex-wrap justify-center gap-x-5 gap-y-1 sm:inset-x-10 sm:bottom-9 sm:justify-between">
        <span id="image-upload-description">{SUPPORTED_FORMATS_SHORT}</span>
        <span className="flex gap-x-5">
          <span id="image-upload-limit">
            Max {MAX_IMAGE_SIZE} px
            <span className="sr-only">: larger images are scaled down</span>
          </span>
          <span id="image-upload-privacy" className="flex items-center gap-1.5">
            <Lock aria-hidden="true" className="size-3" />
            <span>
              Local<span className="sr-only">: nothing is uploaded</span>
            </span>
          </span>
        </span>
      </div>
    </div>
  );
}

/** One of the samples to try: its thumbnail, name and what it is. */
function SampleCard({
  title,
  meta,
  animated = false,
  loading,
  busy,
  onClick,
}: {
  title: string;
  meta: string;
  animated?: boolean;
  loading: boolean;
  busy: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => !busy && onClick()}
      aria-disabled={busy}
      className={cn(
        "bg-surface border-line hover:border-line-strong flex w-full items-center gap-3 rounded-xl border p-2 pr-4 text-left transition-colors aria-disabled:cursor-default",
        busy && !loading && "opacity-60",
        focusRing,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={SAMPLE_THUMB.src}
        alt=""
        width={SAMPLE_THUMB.width / 2}
        height={SAMPLE_THUMB.height / 2}
        className="bg-well h-16 w-24 shrink-0"
      />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-label text-fg flex items-center gap-1.5">
          {loading && (
            <LoaderCircle
              className="size-3.5 animate-spin"
              aria-hidden="true"
            />
          )}
          {loading ? "Loading…" : title}
        </span>
        <span className="text-readout text-fg-muted flex items-center gap-1.5 whitespace-nowrap">
          {animated && (
            <Play className="size-3 fill-current" aria-hidden="true" />
          )}
          {meta}
        </span>
      </span>
    </button>
  );
}

/**
 * A picture, 1-bit: a sun over hills shaded by an ordered dither, drawn on
 * a 16×12 grid of square pixels.
 */
const PICTURE = (() => {
  const ridge = (x: number) =>
    Math.min(4 + Math.abs(x - 5), 7 + Math.abs(x - 11));
  let path = "";
  for (let y = 0; y < 12; y++) {
    for (let x = 0; x < 16; x++) {
      const frame = x === 0 || x === 15 || y === 0 || y === 11;
      const sun = (x - 11) ** 2 + (y - 3.5) ** 2 <= 4.5;
      const depth = y - ridge(x);
      const hill =
        depth === 0 ||
        (depth > 0 && depth <= 2 && (x + y) % 2 === 0) ||
        (depth > 2 && !(x % 2 === 0 && y % 2 === 0));
      if (frame || sun || hill) path += `M${x} ${y}h1v1h-1z`;
    }
  }
  return path;
})();

function DitheredPicture({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 12"
      shapeRendering="crispEdges"
      className={className}
    >
      <path d={PICTURE} fill="currentColor" />
    </svg>
  );
}
