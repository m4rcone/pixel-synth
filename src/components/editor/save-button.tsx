"use client";

import { useId, useState } from "react";
import { Copy, Download } from "lucide-react";
import { useCanvasContext } from "@/contexts/canvas-context";
import {
  currentFrames,
  frameResult,
  isFrameCurrent,
  useEditorActions,
  useEditorState,
} from "@/contexts/editor-context";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { exportFileName, typedFileName } from "@/lib/editor/file-name";
import { useCommandKey } from "@/hooks/use-command-key";
import { track } from "@/lib/track";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Segmented } from "@/components/ui/segmented";
import {
  defaultExportFactor,
  defaultGifFactor,
  EXPORT_FACTORS,
  exportFits,
  gifExportFits,
  type ExportFactor,
} from "@/lib/editor/export";
import { TooManyColorsError } from "@/lib/editor/gif/errors";
import { ExportUnsupportedError } from "@/lib/editor/render-client";
import { processedSize } from "@/lib/editor/settings";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

type Format = "gif" | "png";

/** Ids the editor's Cmd/Ctrl+S shortcut presses. */
export const SAVE_TRIGGER_ID = "save-trigger";
export const SAVE_ACTION_ID = "save-action";

/**
 * Whether this browser can put a PNG on the clipboard. A pending blob is
 * handed over (Safari only accepts a clipboard write within the click).
 */
function canCopyImages() {
  return (
    typeof ClipboardItem !== "undefined" &&
    typeof navigator.clipboard?.write === "function" &&
    (typeof ClipboardItem.supports !== "function" ||
      ClipboardItem.supports("image/png"))
  );
}

export function SaveButton() {
  const state = useEditorState();
  const { result, settings, source } = state;
  const { exportPng, exportGif, markSaved } = useEditorActions();
  const { frame } = useCanvasContext();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<Format>("png");
  const [factor, setFactor] = useState<ExportFactor>(1);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  // Known only in the browser, once the dialog has opened.
  const [copyable, setCopyable] = useState(false);
  // The file name the visitor typed; null follows the suggested one.
  const [typedName, setTypedName] = useState<string | null>(null);
  const nameId = useId();
  const command = useCommandKey();

  const animation = source?.animation;
  const frameCount = animation?.frames.length ?? 1;
  // PNG saves the shown frame (the only one of a still image). While a
  // render runs, what's on screen is the previous settings' result: it would
  // be saved under the new settings' name, so saving waits.
  const still = frameResult(state, frame);
  const stillReady = !!still && isFrameCurrent(state, frame);
  const gifFrames = animation ? currentFrames(state) : null;
  // Nothing current to save until a later render succeeds (the page says
  // why).
  const renderFailed = state.renderFailed;
  const gifHint =
    animation && !gifFrames
      ? renderFailed
        ? "Some frames failed to render. Change a setting to try again."
        : "Wait for every frame to render to save a GIF."
      : null;
  const saveGif = format === "gif" && !!gifFrames;
  const ready = saveGif || stillReady;

  // Every result (each frame of an animation) has the size the settings
  // give, known before the render finishes.
  const { width, height } = source
    ? processedSize(source.pixels, settings.scale)
    : { width: 0, height: 0 };
  const fits = (k: number) =>
    saveGif
      ? gifExportFits(width, height, frameCount, k)
      : exportFits(width, height, k);
  const suggested = saveGif
    ? defaultGifFactor(width, height, frameCount)
    : defaultExportFactor(width, height);
  const extension: Format = saveGif ? "gif" : "png";
  const suggestedName = source
    ? exportFileName(source.name, settings, factor, extension).slice(
        0,
        -extension.length - 1,
      )
    : "";

  /**
   * A PNG of the shown frame at the chosen size, made by the render worker
   * from the rendered pixels (indexed when they have at most 256 colors).
   * Without CompressionStream, the browser's own PNG of the bitmap: null
   * past its canvas limits.
   */
  async function framePng(bitmap: ImageBitmap) {
    try {
      return await exportPng(settings, animation ? frame : 0, factor);
    } catch (error) {
      if (!(error instanceof ExportUnsupportedError)) throw error;
      return canvasPng(bitmap, factor);
    }
  }

  function fail() {
    setError(
      `Your browser couldn’t create a ${width * factor} × ${height * factor} image. Choose a smaller size.`,
    );
  }

  function download(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    // Revoking right away can cancel a large download in Safari.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setOpen(false);
  }

  async function save() {
    // Kept focusable while unavailable (aria-disabled), so focus stays put
    // while an animation's frames go in and out of date.
    if (saving || !ready || !source) return;
    const kind: Format = saveGif ? "gif" : "png";
    // What this save writes, whatever changes while it runs.
    const saved = { source, settings };
    const fileName = (extension: string) =>
      (typedName !== null && typedFileName(typedName, extension)) ||
      exportFileName(source.name, settings, factor, extension);
    setError(null);
    setSaving(true);
    try {
      if (saveGif) {
        setProgress(0);
        const bytes = await exportGif(settings, factor, (done, total) =>
          setProgress(done / total),
        );
        download(new Blob([bytes], { type: "image/gif" }), fileName("gif"));
        markSaved(saved);
        return track("export", { format: kind, scale: factor });
      }
      if (!still || !stillReady) return;
      const blob = await framePng(still);
      if (!blob) {
        track("export_failed", { format: kind, reason: "canvas" });
        return fail();
      }
      download(blob, fileName("png"));
      // One frame of an animation doesn't save the animation.
      if (!animation) markSaved(saved);
      track("export", { format: kind, scale: factor });
    } catch (error) {
      if (error instanceof TooManyColorsError) {
        track("export_failed", { format: kind, reason: "colors" });
        setError(
          "These frames use more than 256 colors, the most a GIF holds.",
        );
      } else {
        console.error(error);
        track("export_failed", { format: kind, reason: "error" });
        fail();
      }
    } finally {
      setSaving(false);
      setProgress(null);
    }
  }

  /** Copies the shown frame as a PNG, at the chosen size. */
  function copy() {
    if (saving || !still || !stillReady) return;
    setError(null);
    setSaving(true);
    // Built within the click, the blob still to come.
    const png = framePng(still).then((blob) => {
      if (!blob) throw new Error("Canvas unavailable");
      return blob;
    });
    navigator.clipboard
      .write([new ClipboardItem({ "image/png": png })])
      .then(() => {
        setOpen(false);
        toast({ message: "Image copied. Paste it anywhere." });
        track("image_copied", { scale: factor });
      })
      .catch((error: unknown) => {
        console.error(error);
        setError(
          "Your browser couldn’t copy the image. Save it instead, or choose a smaller size.",
        );
      })
      .finally(() => setSaving(false));
  }

  const tooLarge = EXPORT_FACTORS.filter((k) => !fits(k));

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setCopyable(canCopyImages());
          setFormat(gifFrames ? "gif" : "png");
          setFactor(
            gifFrames
              ? defaultGifFactor(width, height, frameCount)
              : defaultExportFactor(width, height),
          );
          setError(null);
          setTypedName(null);
        }
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        {/* The top bar's primary action, with its label even on phones. */}
        <Button
          id={SAVE_TRIGGER_ID}
          disabled={!result}
          size="sm"
          aria-keyshortcuts="Meta+S Control+S"
          className="ml-1 h-9 px-3.5 sm:px-4"
        >
          <Download aria-hidden="true" />
          Export
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={16}
        aria-labelledby="save-title"
        className="flex w-88 flex-col gap-4"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="save-title" className="text-section text-fg">
            {animation ? "Save animation" : "Save image"}
          </h2>
          {command && (
            <span aria-hidden="true" className="text-readout text-fg-subtle">
              {command}S
            </span>
          )}
        </div>
        {animation && (
          <div className="flex flex-col gap-2">
            <Segmented
              label="Format"
              options={[
                { value: "gif", label: "Animated GIF", disabled: !gifFrames },
                { value: "png", label: "PNG (this frame)" },
              ]}
              value={saveGif ? "gif" : "png"}
              onChange={(next) => {
                setFormat(next);
                setError(null);
                setFactor(
                  next === "gif"
                    ? defaultGifFactor(width, height, frameCount)
                    : defaultExportFactor(width, height),
                );
              }}
            />
            {gifHint && <p className="text-fg-muted text-hint">{gifHint}</p>}
          </div>
        )}
        <div
          role="group"
          aria-label="Size"
          className="border-line divide-line flex flex-col divide-y overflow-hidden rounded-xl border"
        >
          {EXPORT_FACTORS.map((k) => {
            const selected = k === factor;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={selected}
                aria-label={`${k}x, ${width * k} by ${height * k} pixels${k === suggested ? ", suggested" : ""}`}
                disabled={tooLarge.includes(k)}
                onClick={() => {
                  setFactor(k);
                  setError(null);
                }}
                className={cn(
                  "focus-visible:outline-focus flex h-10 items-center gap-3 px-3 text-left transition-colors outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40",
                  selected ? "bg-accent-tint" : "hover:bg-hover",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-3.5 shrink-0 place-items-center rounded-full border",
                    selected ? "border-fg" : "border-input",
                  )}
                >
                  {selected && <span className="bg-fg size-1.5 rounded-full" />}
                </span>
                <span className="text-label text-fg w-6">×{k}</span>
                <span className="text-readout text-fg-muted">
                  {width * k} × {height * k}
                </span>
                {k === suggested && (
                  <span className="text-readout text-fg-muted ml-auto">
                    Suggested
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={nameId} className="text-label text-fg-muted">
            File name<span className="sr-only">, saved as .{extension}</span>
          </label>
          <div className="border-input has-focus-visible:outline-focus flex h-9 items-center gap-1 rounded-full border px-3.5 has-focus-visible:outline-2">
            <input
              id={nameId}
              value={typedName ?? suggestedName}
              onChange={(event) => setTypedName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void save();
              }}
              autoComplete="off"
              spellCheck={false}
              className="text-readout text-fg min-w-0 flex-1 bg-transparent outline-none"
            />
            <span aria-hidden="true" className="text-readout text-fg-subtle">
              .{extension}
            </span>
          </div>
        </div>
        <p className="text-fg-muted text-hint">
          {saveGif
            ? `${frameCount} frames at ${width * factor} × ${height * factor} px. `
            : "Lossless PNG. "}
          Enlarged without smoothing, so every pixel stays a crisp block.
          {tooLarge.length > 0 &&
            ` ×${tooLarge.join(", ×")} ${tooLarge.length > 1 ? "are" : "is"} too large ${saveGif ? "for a GIF this long" : "for browsers to draw"}.`}
        </p>
        {error && (
          <p role="alert" className="text-danger text-hint">
            {error}
          </p>
        )}
        <div className="border-line flex flex-col gap-3 border-t pt-4">
          <div className="flex gap-2">
            {copyable && !saveGif && (
              <Button
                variant="quiet"
                onClick={copy}
                aria-disabled={saving || !ready}
                className="shrink-0 aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
              >
                <Copy aria-hidden="true" />
                Copy
              </Button>
            )}
            <Button
              id={SAVE_ACTION_ID}
              onClick={save}
              aria-disabled={saving || !ready}
              className="min-w-0 flex-1 aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
            >
              {saving ? (
                progress === null ? (
                  "Saving…"
                ) : (
                  `Saving… ${Math.round(progress * 100)}%`
                )
              ) : !ready ? (
                renderFailed ? (
                  "Render failed"
                ) : (
                  "Rendering…"
                )
              ) : (
                <>
                  <Download aria-hidden="true" />
                  <span>
                    {saveGif ? "Save GIF" : "Save PNG"}
                    <span aria-hidden="true">
                      {` · ${width * factor} × ${height * factor}`}
                    </span>
                    <span className="sr-only">
                      {`, ${width * factor} by ${height * factor} pixels`}
                    </span>
                  </span>
                </>
              )}
            </Button>
          </div>
          <p className="text-fg-muted text-hint">
            Made something nice?{" "}
            <a
              href={siteConfig.links.support}
              target="_blank"
              rel="noopener noreferrer"
              className="text-fg hover:text-fg-strong focus-visible:outline-focus underline underline-offset-4 transition-colors focus-visible:outline-2"
            >
              Buy me a coffee
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * The browser's own RGBA PNG, enlarged on a canvas without smoothing so each
 * pixel becomes a crisp block: where the worker can't encode one. Null past
 * the browser's canvas limits, where browsers fail silently (a null context
 * or blob).
 */
function canvasPng(result: ImageBitmap, factor: number): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = result.width * factor;
  canvas.height = result.height * factor;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(result, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) =>
    canvas.toBlob((blob) => {
      // Release the (possibly huge) canvas memory right away.
      canvas.width = canvas.height = 0;
      resolve(blob);
    }, "image/png"),
  );
}
