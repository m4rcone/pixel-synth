"use client";

import { useEffect, useId, useState } from "react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import {
  exportFileName,
  platesPrefix,
  typedFileName,
} from "@/lib/editor/file-name";
import { useCommandKey } from "@/hooks/use-command-key";
import { track, type ExportFormat } from "@/lib/track";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Segmented } from "@/components/ui/segmented";
import { getAlgorithm } from "@/lib/algorithms";
import {
  defaultExportFactor,
  defaultGifFactor,
  EXPORT_FACTORS,
  exportFits,
  gifExportFits,
  vectorDots,
} from "@/lib/editor/export";
import { TooManyColorsError } from "@/lib/editor/gif/errors";
import { inkList } from "@/lib/editor/plates";
import {
  defaultPrintFactor,
  MIN_PRINT_DPI,
  pixelsPerMeter,
  printDpi,
  printFactors,
  printHeight,
} from "@/lib/editor/print";
import { ExportUnsupportedError } from "@/lib/editor/render-client";
import { characterCount, renderSize } from "@/lib/editor/settings";
import { cn } from "@/lib/utils";

type Format = ExportFormat;

/** A file's extension, and what its name adds to say what it holds. */
const FILES: Record<Format, { extension: string; kind?: string }> = {
  gif: { extension: "gif" },
  png: { extension: "png" },
  svg: { extension: "svg" },
  plates: { extension: "zip", kind: "plates" },
  txt: { extension: "txt" },
};

/**
 * What a text export can't carry, by color mode: a text has one character
 * per cell and no colors, so with either it follows the image's brightness.
 */
const TEXT_NOTES = {
  mono: "",
  palette:
    " The colors stay behind: each character is picked by brightness alone.",
  cmyk: " The four inks’ characters share no grid: the text has one, picked by brightness.",
  rgb: " The three lights’ characters share no grid: the text has one, picked by brightness.",
} as const;

/**
 * Pixels past which a vector file of them gets heavy: every pixel of a
 * dither is a shape of its own.
 */
const HEAVY_VECTOR_PIXELS = 600_000;

/** Inks listed by name in the dialog; the rest are counted. */
const INKS_SHOWN = 8;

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
  const { result, settings, source, print } = state;
  const {
    exportPng,
    exportGif,
    exportPlates,
    exportSvg,
    exportText,
    plateInks,
    markSaved,
  } = useEditorActions();
  const { frame, playing } = useCanvasContext();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<Format>("png");
  const [chosen, setChosen] = useState(1);
  // Plates: black for film and masters, or each in its ink's color; and, in
  // a palette, one for the paper color too.
  const [plateColors, setPlateColors] = useState<"black" | "ink">("black");
  const [paperless, setPaperless] = useState(false);
  const [plateFiles, setPlateFiles] = useState<"png" | "svg">("png");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  // Known only in the browser, once the dialog has opened.
  const [copyable, setCopyable] = useState(false);
  // The inks that print anything in the frame shown, once counted.
  const [used, setUsed] = useState<{ of: string; inks: string[] } | null>(null);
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
  const family =
    settings.algorithm === "none"
      ? null
      : getAlgorithm(settings.algorithm)?.category;
  // Only characters can be saved as text.
  const characters = family === "ascii";
  // A GIF that can't be saved yet leaves the frame's PNG.
  const kind: Format = saveGif
    ? "gif"
    : format === "gif" || (format === "txt" && !characters)
      ? "png"
      : format;
  const ready = saveGif || stillReady;

  // Every result (each frame of an animation) has the size the settings
  // give, known before the render finishes.
  const { width, height } = source
    ? renderSize(source.pixels, settings)
    : { width: 0, height: 0 };
  // With a print size, the enlargements that reach print densities (a GIF
  // carries none); else the usual ones.
  const sizes = (of: Format) => {
    const fits = (k: number) =>
      of === "gif"
        ? gifExportFits(width, height, frameCount, k)
        : exportFits(width, height, k);
    const printed =
      print && of !== "gif" && width > 0
        ? printFactors({ width, height }, print)
        : [];
    const choices: { factor: number; dpi?: number; fits: boolean }[] =
      printed.length
        ? printed.map(({ factor, dpi }) => ({ factor, dpi, fits: true }))
        : EXPORT_FACTORS.map((k) => ({
            factor: k,
            dpi: print && of !== "gif" ? printDpi(width * k, print) : undefined,
            fits: fits(k),
          }));
    const suggested =
      (printed.length ? defaultPrintFactor(printed) : undefined) ??
      (of === "gif"
        ? defaultGifFactor(width, height, frameCount)
        : defaultExportFactor(width, height));
    return { choices, suggested };
  };
  const { choices, suggested } = sizes(kind);
  // The settings can change behind the dialog (undo): a size that is gone,
  // or too large now, gives way to the suggested one.
  const factor = choices.some(
    (choice) => choice.factor === chosen && choice.fits,
  )
    ? chosen
    : suggested;
  // Vectors have no pixels to enlarge: they take any size. Neither has text.
  const vector = kind === "svg" || (kind === "plates" && plateFiles === "svg");
  const text = kind === "txt";
  const sized = !vector && !text;
  const scale = sized ? factor : 1;
  const tooLarge = sized ? choices.filter((choice) => !choice.fits) : [];
  const dpi =
    print && kind !== "gif" && sized ? printDpi(width * scale, print) : null;
  const density =
    print && kind !== "gif" ? pixelsPerMeter(width * scale, print) : undefined;
  // A screen's dots are drawn as their own outlines; any other look, pixel
  // by pixel.
  const smooth = vectorDots(settings, family === "screen");
  // A text has a character per cell.
  const grid = text ? characterCount(width, height, settings.ascii.size) : null;
  const { extension, kind: holds } = FILES[kind];
  const suggestedName = source
    ? exportFileName(source.name, settings, scale, extension, holds).slice(
        0,
        -extension.length - 1,
      )
    : "";
  // What a plates export writes: known from the settings, but for a palette,
  // whose colors the render resolves and may not all use.
  const listed =
    kind === "plates"
      ? inkList(settings, state.resultPalette, paperless).inks
      : null;
  // (Not while an animation plays: the frame saved is the one it stops at.)
  const counting =
    open &&
    listed &&
    settings.color.mode === "palette" &&
    stillReady &&
    !(animation && playing)
      ? `${frame} ${paperless} ${JSON.stringify(settings)}`
      : null;
  useEffect(() => {
    if (!counting) return;
    let stale = false;
    plateInks(settings, animation ? frame : 0, paperless).then(
      (inks) => !stale && setUsed({ of: counting, inks }),
      // Then every color stays listed.
      (error: unknown) => console.warn(error),
    );
    return () => {
      stale = true;
    };
    // `counting` holds everything the count depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counting, plateInks]);
  const inks =
    listed && used && used.of === counting
      ? listed.filter((ink) => used.inks.includes(ink.id))
      : listed;
  const paperColor =
    settings.color.mode === "palette"
      ? inkList(settings, state.resultPalette).paper
      : null;
  // What a file holds one of per plate or layer: RGB's are lights, and a
  // palette's layers its colors.
  const part = settings.color.mode === "rgb" ? "light" : "ink";
  // Plates and vectors are what goes to the press, which misregisters them
  // itself: the image's misregistration stays with its pixels.
  const registered =
    (kind === "plates" || kind === "svg") &&
    settings.misregister > 0 &&
    inkList(settings, state.resultPalette).inks.length > 1;

  /**
   * A PNG of the shown frame at the chosen size, made by the render worker
   * from the rendered pixels (indexed when they have at most 256 colors).
   * Without CompressionStream, the browser's own PNG of the bitmap: null
   * past its canvas limits.
   */
  async function framePng(bitmap: ImageBitmap) {
    try {
      return await exportPng(settings, animation ? frame : 0, scale, density);
    } catch (error) {
      if (!(error instanceof ExportUnsupportedError)) throw error;
      return canvasPng(bitmap, scale);
    }
  }

  function fail() {
    setError(
      !sized
        ? "Your browser couldn’t write this file. Lower the resolution and try again."
        : `Your browser couldn’t create a ${width * scale} × ${height * scale} image. Choose a smaller size.`,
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
    // What this save writes, whatever changes while it runs.
    const saved = { source, settings };
    const fileName =
      (typedName !== null && typedFileName(typedName, extension)) ||
      exportFileName(source.name, settings, scale, extension, holds);
    setError(null);
    setSaving(true);
    try {
      if (saveGif) {
        setProgress(0);
        const bytes = await exportGif(settings, factor, (done, total) =>
          setProgress(done / total),
        );
        download(new Blob([bytes], { type: "image/gif" }), fileName);
        markSaved(saved);
        return track("export", { format: kind, scale: factor });
      }
      if (!still || !stillReady) return;
      const shown = animation ? frame : 0;
      const blob =
        kind === "plates"
          ? await exportPlates(settings, shown, scale, {
              name: platesPrefix(fileName),
              files: plateFiles,
              colors: plateColors,
              paperless,
              pixelsPerMeter: density,
              print,
            })
          : kind === "svg"
            ? await exportSvg(settings, shown, { print })
            : text
              ? await exportText(settings, shown)
              : await framePng(still);
      if (!blob) {
        track("export_failed", { format: kind, reason: "canvas" });
        return fail();
      }
      download(blob, fileName);
      // One frame of an animation doesn't save the animation.
      if (!animation) markSaved(saved);
      track("export", { format: kind, scale });
    } catch (error) {
      if (error instanceof TooManyColorsError) {
        track("export_failed", { format: kind, reason: "colors" });
        setError(
          "These frames use more than 256 colors, the most a GIF holds.",
        );
      } else if (error instanceof ExportUnsupportedError) {
        // Only a PNG has another way out (the browser's own, from a canvas).
        track("export_failed", { format: kind, reason: "canvas" });
        setError(
          "This browser can’t write these files. Save a PNG instead, or try a current browser.",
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

  /**
   * Copies the shown frame: as a PNG at the chosen size, or an ASCII
   * render's characters as text.
   */
  function copy() {
    if (saving || !still || !stillReady) return;
    setError(null);
    setSaving(true);
    // Built within the click, the blob still to come.
    const blob = (
      text ? exportText(settings, animation ? frame : 0) : framePng(still)
    ).then((blob) => {
      if (!blob) throw new Error("Canvas unavailable");
      // The clipboard takes plain text without a character set.
      return text ? new Blob([blob], { type: "text/plain" }) : blob;
    });
    navigator.clipboard
      .write([new ClipboardItem({ [text ? "text/plain" : "image/png"]: blob })])
      .then(() => {
        setOpen(false);
        if (text) {
          return toast({
            message: "Text copied. Paste it where the font is monospaced.",
          });
        }
        toast({ message: "Image copied. Paste it anywhere." });
        track("image_copied", { scale });
      })
      .catch((error: unknown) => {
        console.error(error);
        setError(
          text
            ? "Your browser couldn’t copy the text. Save it instead."
            : "Your browser couldn’t copy the image. Save it instead, or choose a smaller size.",
        );
      })
      .finally(() => setSaving(false));
  }

  /** Switches the format, at the size suggested for it. */
  function choose(next: Format) {
    setFormat(next);
    setError(null);
    setTypedName(null);
    setChosen(sizes(next === "gif" && !gifFrames ? "png" : next).suggested);
  }

  const pixels = `${width * scale} × ${height * scale}`;
  const printed = print
    ? `${print.width} × ${printHeight({ width, height }, print)} ${print.unit}`
    : null;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setCopyable(canCopyImages());
          const first: Format = gifFrames ? "gif" : "png";
          setFormat(first);
          setChosen(sizes(first).suggested);
          setError(null);
          setTypedName(null);
        }
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        {/* The top bar's primary action, with its label wherever it fits:
            on all but the narrowest phones. */}
        <Button
          id={SAVE_TRIGGER_ID}
          disabled={!result}
          size="sm"
          aria-keyshortcuts="Meta+S Control+S"
          title="Export"
          className="max-xs:size-9 xs:ml-1 xs:px-3.5 h-9 px-0 sm:px-4"
        >
          <Download aria-hidden="true" />
          <span className="max-xs:sr-only">Export</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={16}
        aria-labelledby="save-title"
        // Plates add rows: on a short screen the dialog scrolls (its rows
        // keep their height) instead of running past the edge.
        className="flex max-h-(--radix-popover-content-available-height) w-88 flex-col gap-4 overflow-y-auto *:shrink-0"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="save-title" className="text-section text-fg">
            Export
          </h2>
          {command && (
            <span aria-hidden="true" className="text-readout text-fg-subtle">
              {command}S
            </span>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Segmented
            label="Format"
            options={[
              ...(animation
                ? [
                    {
                      value: "gif" as const,
                      label: (
                        <>
                          <span className="sr-only">Animated </span>GIF
                        </>
                      ),
                      disabled: !gifFrames,
                    },
                  ]
                : []),
              {
                value: "png" as const,
                label: animation ? (
                  <>
                    PNG<span className="sr-only"> (this frame)</span>
                  </>
                ) : (
                  "PNG"
                ),
              },
              {
                value: "svg" as const,
                label: animation ? (
                  <>
                    SVG<span className="sr-only"> (this frame)</span>
                  </>
                ) : (
                  "SVG"
                ),
              },
              {
                value: "plates" as const,
                label: animation ? (
                  <>
                    Plates<span className="sr-only"> (this frame)</span>
                  </>
                ) : (
                  "Plates"
                ),
              },
              ...(characters
                ? [
                    {
                      value: "txt" as const,
                      label: animation ? (
                        <>
                          Text<span className="sr-only"> (this frame)</span>
                        </>
                      ) : (
                        "Text"
                      ),
                    },
                  ]
                : []),
            ]}
            value={kind}
            onChange={choose}
          />
          {gifHint && <p className="text-fg-muted text-hint">{gifHint}</p>}
          {animation && kind !== "gif" && (
            <p className="text-fg-muted text-hint">Saves the frame shown.</p>
          )}
        </div>
        {inks && (
          <div className="flex flex-col gap-3">
            <ul
              aria-label="Plates"
              className="flex flex-wrap gap-x-3 gap-y-1.5"
            >
              {inks.slice(0, INKS_SHOWN).map((ink) => (
                <li
                  key={ink.id}
                  className="text-readout text-fg flex items-center gap-1.5"
                >
                  <span
                    aria-hidden="true"
                    className="border-line-strong size-3 border"
                    style={{ backgroundColor: ink.color }}
                  />
                  {ink.name}
                </li>
              ))}
              {inks.length > INKS_SHOWN && (
                <li className="text-readout text-fg-muted">
                  +{inks.length - INKS_SHOWN} more
                </li>
              )}
            </ul>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-2">
                <span className="text-label text-fg-muted">Plates in</span>
                <Segmented
                  label="Plates in"
                  options={[
                    { value: "black", label: "Black" },
                    { value: "ink", label: "Ink" },
                  ]}
                  value={plateColors}
                  onChange={setPlateColors}
                />
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-label text-fg-muted">Files</span>
                <Segmented
                  label="Files"
                  options={[
                    { value: "png", label: "PNG" },
                    { value: "svg", label: "SVG" },
                  ]}
                  value={plateFiles}
                  onChange={setPlateFiles}
                />
              </div>
            </div>
            {paperColor && (
              <div className="flex items-center gap-2">
                <Checkbox
                  id="plates-paper"
                  checked={paperless}
                  onCheckedChange={(checked) => setPaperless(checked === true)}
                />
                <Label
                  htmlFor="plates-paper"
                  className="text-hint text-fg-muted"
                >
                  A plate for the lightest color too ({paperColor})
                </Label>
              </div>
            )}
          </div>
        )}
        {sized && (
          <div
            role="group"
            aria-label="Size"
            className="border-line divide-line flex flex-col divide-y overflow-hidden rounded-xl border"
          >
            {choices.map(({ factor: k, dpi: at, fits }) => {
              const selected = k === factor;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${k}x, ${width * k} by ${height * k} pixels${at ? `, ${Math.round(at)} dots per inch` : ""}${k === suggested ? ", suggested" : ""}`}
                  disabled={!fits}
                  onClick={() => {
                    setChosen(k);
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
                    {selected && (
                      <span className="bg-fg size-1.5 rounded-full" />
                    )}
                  </span>
                  <span className="text-label text-fg w-7">×{k}</span>
                  <span className="text-readout text-fg-muted">
                    {width * k} × {height * k}
                  </span>
                  <span className="text-readout text-fg-muted ml-auto">
                    {[
                      at ? `${Math.round(at)} DPI` : null,
                      k === suggested ? "Suggested" : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </button>
              );
            })}
          </div>
        )}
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
          {kind === "gif"
            ? `${frameCount} frames at ${pixels} px. `
            : kind === "plates"
              ? `A ZIP with ${plateFiles === "svg" ? "an SVG" : "a PNG"} per ${part}${plateColors === "black" ? ", black where it prints," : ""} and the image they ${part === "light" ? "make" : "print"}, all in register. `
              : kind === "svg"
                ? `A vector file with a layer per ${settings.color.mode === "palette" ? "color" : part}. `
                : text
                  ? ""
                  : "Lossless PNG. "}
          {grid
            ? `The characters as plain text, ${grid.columns} to a line and ${grid.rows} lines, for a monospaced font.${TEXT_NOTES[settings.color.mode]}`
            : vector
              ? `${
                  smooth
                    ? "The screen’s dots are drawn as smooth outlines"
                    : "Every pixel is drawn as a square"
                }, sharp at any size.${
                  !smooth && width * height > HEAVY_VECTOR_PIXELS
                    ? " An image this large makes a heavy file: a lower resolution keeps it light."
                    : ""
                }`
              : "Enlarged without smoothing, so every pixel stays a crisp block."}
          {registered &&
            (kind === "plates"
              ? " The misregistration is left out: the press adds its own."
              : ` The ${part}s are in register: the misregistration is left out.`)}
          {tooLarge.length > 0 &&
            ` ×${tooLarge.map((choice) => choice.factor).join(", ×")} ${tooLarge.length > 1 ? "are" : "is"} too large ${kind === "gif" ? "for a GIF this long" : "for browsers to draw"}.`}
          {printed &&
            kind !== "gif" &&
            !text &&
            ` Opens at ${printed}.${dpi !== null && dpi < MIN_PRINT_DPI - 0.5 ? ` Under ${MIN_PRINT_DPI} DPI, a printer may soften the pixels’ edges.` : ""}`}
        </p>
        {error && (
          <p role="alert" className="text-danger text-hint">
            {error}
          </p>
        )}
        <div className="border-line flex flex-col gap-3 border-t pt-4">
          <div className="flex gap-2">
            {copyable && (kind === "png" || text) && (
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
                    {kind === "gif"
                      ? "Save GIF"
                      : kind === "plates"
                        ? "Save plates"
                        : kind === "svg"
                          ? "Save SVG"
                          : text
                            ? "Save text"
                            : "Save PNG"}
                    {sized && (
                      <>
                        <span aria-hidden="true">{` · ${pixels}`}</span>
                        <span className="sr-only">
                          {`, ${width * scale} by ${height * scale} pixels`}
                        </span>
                      </>
                    )}
                  </span>
                </>
              )}
            </Button>
          </div>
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
