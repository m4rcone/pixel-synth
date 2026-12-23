"use client";

import type { ChangeEvent } from "react";
import { LoaderCircle, Lock, Upload } from "lucide-react";
import { resetSettings, useEditorState } from "@/contexts/editor-context";
import type { EditorTexts } from "@/i18n/en/editor";
import { useEditorTexts, useLocale } from "@/i18n/texts";
import { sameValue } from "@/lib/editor/history";
import {
  MAX_IMAGE_SIZE,
  SUPPORTED_FORMATS_SHORT,
  SUPPORTED_IMAGE_TYPES,
} from "@/lib/editor/load-image";
import type { EditorSettings } from "@/lib/editor/settings";
import { STARTERS } from "@/lib/starters";
import { cn } from "@/lib/utils";
import { getWork, workCard, WORKS, type Work } from "@/lib/works";
import { useCommandKey } from "@/hooks/use-command-key";
import { useOpenOwnImage } from "@/hooks/use-image-drop";
import { useLoadSample } from "@/hooks/use-load-sample";
import { useLoadWork } from "@/hooks/use-load-work";
import { LocaleLink } from "@/components/locale-link";
import { buttonVariants } from "@/components/ui/button";
import { focusRing, textLink } from "@/components/ui/link-styles";

/** What a look is called: its algorithm, then its colors. */
function lookName(
  { algorithm, color }: EditorSettings,
  { start, panel }: EditorTexts,
): string {
  const { mode, palette } = color;
  const colors =
    mode === "mono"
      ? panel.oneBit
      : mode === "cmyk"
        ? "CMYK"
        : mode === "rgb"
          ? "RGB"
          : palette === "custom"
            ? start.customPalette
            : palette === "extracted"
              ? start.extracted
              : panel.palettes[palette];
  const name =
    algorithm === "none" ? start.noDither : panel.algorithms[algorithm];
  return `${name} · ${colors}`;
}

/**
 * The empty editor: where to drop or choose an image, and works to start
 * from. The page takes the drops; `isDragging` marks where they go.
 */
export function ImageDropzone({ isDragging }: { isDragging: boolean }) {
  const { opening, settings } = useEditorState();
  const openFile = useOpenOwnImage();
  const { loadSample, loading: loadingSample } = useLoadSample();
  const { loadWork, loading: loadingWork } = useLoadWork();
  const command = useCommandKey();
  const locale = useLocale();
  const texts = useEditorTexts();
  const { start } = texts;
  // Settings of their own (from a link, or tried before an image): a work
  // brings only its picture, so they see those settings on it.
  const ownSettings = !sameValue(settings, resetSettings(settings));

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void openFile(file, "upload");
  }

  // Unavailable while a sample or work loads, but never `disabled`: a
  // focused button that turns disabled drops focus to the page.
  const sampleBusy = loadingSample !== null || loadingWork !== null;
  // The user's own image (an upload, paste or drop) is being read.
  const openingOwn = opening && !sampleBusy;

  return (
    <div
      className={cn(
        "@container relative flex min-h-140 shrink-0 grow items-center justify-center px-6 pt-10 pb-28 transition-colors sm:px-10 sm:pb-18",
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

      <div className="relative flex w-full max-w-4xl flex-col items-center text-center">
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
          {start.title}
        </p>
        <p className="text-fg-muted mt-3 text-balance">{start.text}</p>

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
            {openingOwn && <span aria-hidden="true">{start.opening}</span>}
            <span id="dropzone-choose" className={cn(openingOwn && "sr-only")}>
              {start.choose}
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

        <p
          id="dropzone-works"
          className="text-eyebrow text-fg-muted mt-12 text-balance"
        >
          {ownSettings
            ? start.worksWith(lookName(settings, texts))
            : start.works}
        </p>
        <ul
          aria-labelledby="dropzone-works"
          // One column or one row: two of the three never leave the last alone.
          className="mt-5 grid w-full gap-3 text-left @lg:grid-cols-3"
        >
          {STARTERS.map(({ slug, focus }) => {
            const work = getWork(slug)!;
            return (
              <li key={slug} className="min-w-0">
                <WorkButton
                  work={work}
                  recipe={start.starters[slug]}
                  focus={focus}
                  loading={loadingWork === slug}
                  busy={sampleBusy}
                  onClick={() => loadWork(work, { recipe: !ownSettings })}
                />
              </li>
            );
          })}
        </ul>
        <p className="text-fg-muted mt-5 text-sm">
          <LocaleLink locale={locale} href="/gallery" className={textLink}>
            {start.gallery(WORKS.length)}
          </LocaleLink>{" "}
          {start.sample.before}{" "}
          <button
            type="button"
            onClick={() => !sampleBusy && loadSample("animated")}
            aria-disabled={sampleBusy}
            className={cn(textLink, "aria-disabled:cursor-default")}
          >
            {loadingSample === "animated"
              ? start.sample.loading
              : start.sample.name}
          </button>{" "}
          {start.sample.after}
        </p>
      </div>

      {/* Readouts along the bottom of the frame: formats, size limit and
          privacy. */}
      <div className="text-readout text-fg-subtle absolute inset-x-8 bottom-8 flex flex-wrap justify-center gap-x-5 gap-y-1 sm:inset-x-10 sm:bottom-9 sm:justify-between">
        <span id="image-upload-description">{SUPPORTED_FORMATS_SHORT}</span>
        <span className="flex gap-x-5">
          <span id="image-upload-limit">
            {start.limit(MAX_IMAGE_SIZE)}
            <span className="sr-only">{start.limitNote}</span>
          </span>
          <span id="image-upload-privacy" className="flex items-center gap-1.5">
            <Lock aria-hidden="true" className="size-3" />
            <span>
              {start.local}
              <span className="sr-only">{start.localNote}</span>
            </span>
          </span>
        </span>
      </div>
    </div>
  );
}

/**
 * A work to start from: a crop of its card 1:1, its title and recipe, side
 * by side in a column and one over the other in a row. With the visitor's
 * own settings, only its picture opens.
 */
function WorkButton({
  work,
  recipe,
  focus,
  loading,
  busy,
  onClick,
}: {
  work: Work;
  /** Its recipe in a few words. */
  recipe: string;
  /** The crop's center, as an object-position. */
  focus: string;
  loading: boolean;
  busy: boolean;
  onClick: () => void;
}) {
  const { start, workTitle } = useEditorTexts();
  return (
    <button
      type="button"
      onClick={() => !busy && onClick()}
      aria-disabled={busy}
      className={cn(
        "bg-surface border-line hover:border-line-strong flex size-full items-center gap-3.5 rounded-xl border p-2.5 text-left transition-colors aria-disabled:cursor-default @lg:flex-col @lg:items-stretch @lg:gap-3",
        busy && !loading && "opacity-60",
        focusRing,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={workCard(work).src}
        alt=""
        width={112}
        height={84}
        className="pixelated bg-well h-21 w-28 shrink-0 object-none @lg:h-24 @lg:w-full"
        style={{ objectPosition: focus }}
      />
      <span className="flex min-w-0 flex-col gap-1 @lg:px-1 @lg:pb-0.5">
        <span className="text-cta text-fg flex items-center gap-1.5 font-semibold">
          {loading && (
            <LoaderCircle
              className="size-3.5 shrink-0 animate-spin"
              aria-hidden="true"
            />
          )}
          {loading ? start.loading : workTitle(work)}
        </span>
        {/* Wraps between its parts, never inside a size like "160 × 144". */}
        <span className="text-readout text-fg-muted">
          {recipe
            .split(" · ")
            .map((part) => part.replaceAll(" ", "\u00a0"))
            .join("\u00a0· ")}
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
