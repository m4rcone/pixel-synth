"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import {
  Columns2,
  Grid3x3,
  ImageIcon,
  Minus,
  Pause,
  Play,
  Plus,
} from "lucide-react";
import { useCanvasContext, type Compare } from "@/contexts/canvas-context";
import { useEditorState } from "@/contexts/editor-context";
import {
  frameLabel,
  useAnimationControls,
} from "@/hooks/use-animation-playback";
import { useCanvasZoom } from "@/hooks/use-canvas-zoom";
import {
  formatZoom,
  presetLabel,
  ZOOM_PRESETS,
  ZOOM_STEP,
  type Zoom,
} from "@/lib/editor/zoom";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Segmented } from "@/components/ui/segmented";
import { Slider } from "@/components/ui/slider";
import { getAlgorithm } from "@/lib/algorithms";
import type { EditorSettings } from "@/lib/editor/settings";
import { getPalettePreset } from "@/lib/palettes";
import { cn } from "@/lib/utils";

type CanvasToolbarProps = {
  onStatusChange?: (message: string) => void;
};

const COMPARE_MESSAGES: Record<Compare, string> = {
  original: "Showing original image.",
  split: "Split view on. Original on the left, result on the right.",
  result: "Showing processed image.",
};

export function CanvasToolbar({ onStatusChange }: CanvasToolbarProps) {
  const { status, result } = useEditorState();
  const { compare, setCompare } = useCanvasContext();

  return (
    // Sheets under the image, on its well: the view's controls (and an
    // animation's playback) belong to the image, not to the page.
    <div className="flex flex-col items-center gap-2 px-3 pt-2 pb-3 sm:pb-5">
      <PlaybackBar onStatusChange={onStatusChange} />
      <div className="bg-raised shadow-panel flex max-w-full items-center gap-1 rounded-full p-1 sm:gap-1.5">
        <ZoomControls
          disabled={status === "empty"}
          onStatusChange={onStatusChange}
        />
        <span aria-hidden="true" className="bg-line h-5 w-px" />
        <Segmented
          label="Compare"
          value={compare}
          disabled={!result}
          className="w-auto"
          options={[
            { value: "original", label: "Original", icon: ImageIcon },
            { value: "split", label: "Split", icon: Columns2 },
            { value: "result", label: "Result", icon: Grid3x3 },
          ].map(({ value, label, icon: Icon }) => ({
            value: value as Compare,
            // Icons on phones, where the toolbar is tight; words from sm.
            label: (
              <>
                <Icon aria-hidden="true" className="size-4 sm:hidden" />
                <span className="max-sm:sr-only">{label}</span>
              </>
            ),
          }))}
          onChange={(next) => {
            setCompare(next);
            onStatusChange?.(COMPARE_MESSAGES[next]);
          }}
        />
      </div>
    </div>
  );
}

const ZOOM_CHOICES: { value: Zoom; label: string; key: string }[] = [
  { value: "fit", label: "Fit", key: "0" },
  ...ZOOM_PRESETS.map((zoom) => ({
    value: zoom,
    label: presetLabel(zoom) ?? "",
    key: String(zoom),
  })),
];

/**
 * The zoom readout opens Fit and the presets; − and + step it (pinch and
 * the presets do on phones).
 */
function ZoomControls({
  disabled,
  onStatusChange,
}: CanvasToolbarProps & { disabled: boolean }) {
  const { zoom, current, fit, zoomTo, zoomBy } = useCanvasZoom();
  const [open, setOpen] = useState(false);
  const announce = (next: Zoom) =>
    onStatusChange?.(
      next === "fit"
        ? `Zoom to fit, ${formatZoom(fit)}.`
        : `Zoom ${presetLabel(next) ?? formatZoom(next)}.`,
    );
  const readout =
    zoom === "fit"
      ? `Fit ${formatZoom(fit)}`
      : (presetLabel(zoom) ?? formatZoom(current));

  return (
    <div className="flex items-center gap-0.5">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Zoom out"
        disabled={disabled}
        className="max-sm:hidden"
        onClick={() => announce(zoomBy(1 / ZOOM_STEP))}
      >
        <Minus aria-hidden="true" />
      </Button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            className="text-readout text-fg hover:bg-hover focus-visible:outline-focus h-8 min-w-16 rounded-full px-2 tabular-nums transition-colors outline-none focus-visible:outline-2 disabled:opacity-40"
          >
            <span className="sr-only">Zoom: </span>
            {readout}
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" aria-label="Zoom" className="w-44 p-1">
          <ul className="flex flex-col">
            {ZOOM_CHOICES.map((choice) => (
              <li
                key={choice.key}
                // From md, Fit and 1:1 have their own buttons in the bar.
                className={cn(
                  (choice.value === "fit" || choice.value === 1) && "md:hidden",
                )}
              >
                <button
                  type="button"
                  aria-pressed={zoom === choice.value}
                  onClick={() => {
                    announce(zoomTo(choice.value));
                    setOpen(false);
                  }}
                  className={cn(
                    "focus-visible:outline-focus text-ui flex w-full items-center justify-between rounded-md px-2.5 py-2 transition-colors outline-none focus-visible:outline-2",
                    zoom === choice.value
                      ? "bg-accent-tint text-fg-strong"
                      : "text-fg hover:bg-hover",
                  )}
                >
                  {choice.label}
                  {/* The canvas's keys (its description lists them). */}
                  <kbd aria-hidden="true" className="text-readout">
                    {choice.key}
                  </kbd>
                </button>
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Zoom in"
        disabled={disabled}
        className="max-sm:hidden"
        onClick={() => announce(zoomBy(ZOOM_STEP))}
      >
        <Plus aria-hidden="true" />
      </Button>
      <span
        aria-hidden="true"
        className="bg-line mx-1 h-5 w-px max-md:hidden"
      />
      {(["fit", 1] as const).map((target) => (
        <Button
          key={target}
          variant="ghost"
          size="sm"
          disabled={disabled}
          aria-pressed={zoom === target}
          className="aria-pressed:bg-hover px-2.5 max-md:hidden"
          onClick={() => announce(zoomTo(target))}
        >
          {target === "fit" ? "Fit" : "1:1"}
        </Button>
      ))}
    </div>
  );
}

/** Play/pause and frame scrubbing, shown only for animations. */
function PlaybackBar({ onStatusChange }: CanvasToolbarProps) {
  const {
    animation,
    count,
    frame,
    playing,
    togglePlaying,
    setFrame,
    setPlaying,
  } = useAnimationControls();
  if (!animation) return null;

  return (
    <div className="bg-raised shadow-panel flex w-full max-w-md items-center gap-3 rounded-full p-1 pr-3">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={playing ? "Pause animation" : "Play animation"}
        onClick={() => {
          togglePlaying();
          onStatusChange?.(
            playing ? "Animation paused." : "Animation playing.",
          );
        }}
      >
        {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
      </Button>
      <Slider
        aria-label="Frame"
        aria-valuetext={frameLabel(frame, count)}
        min={0}
        max={count - 1}
        step={1}
        value={[frame]}
        onValueChange={([value]) => {
          setPlaying(false);
          setFrame(value);
        }}
        className="min-w-0 flex-1"
      />
      <span className="text-readout text-fg-muted shrink-0 tabular-nums">
        {frameLabel(frame, count)}
      </span>
    </div>
  );
}

/**
 * In the corner of the image while it opens or renders. The page's live
 * region says so to screen readers; this is for the eyes only.
 */
export function BusyChip() {
  const { isRendering, opening, renderProgress } = useEditorState();
  // An animation's progress bar says it already.
  if (!(isRendering || opening) || renderProgress) return null;
  return (
    <span
      aria-hidden="true"
      className="bg-raised shadow-panel text-label text-fg pointer-events-none absolute top-3 right-3 flex items-center gap-1.5 rounded-full py-1 pr-2.5 pl-2"
    >
      <LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none" />
      {opening ? "Opening" : "Processing"}
    </span>
  );
}

/** The look's name in a caption: algorithm, then colors. */
export function lookLabel(settings: EditorSettings): string {
  const algorithm =
    settings.algorithm === "none"
      ? "No dither"
      : (getAlgorithm(settings.algorithm)?.shortName ?? settings.algorithm);
  const { mode, palette } = settings.color;
  const colors =
    mode === "mono"
      ? "1-bit"
      : mode === "cmyk"
        ? "CMYK"
        : mode === "rgb"
          ? "RGB"
          : palette === "custom"
            ? "Custom palette"
            : palette === "extracted"
              ? "Colors from the image"
              : (getPalettePreset(palette)?.name ?? palette);
  return `${algorithm} · ${colors}`;
}

/**
 * Under the image: what it shows (the look, its processed size, the zoom)
 * and how the last render went.
 */
export function CanvasCaption() {
  const { settings, result, isRendering, renderMs, preview } = useEditorState();
  const { current } = useCanvasZoom();
  // Phones keep the room for the look: just the time.
  const status = isRendering ? (
    "Rendering…"
  ) : preview ? (
    "Preview"
  ) : renderMs !== null ? (
    <>
      <span className="max-sm:hidden">Rendered in </span>
      {renderMs} ms
    </>
  ) : null;
  return (
    <div className="text-readout text-fg-muted flex items-center justify-between gap-4 px-4 pt-2 sm:px-6">
      <p className="min-w-0 truncate">
        {lookLabel(settings)}
        {result && (
          <span className="max-sm:hidden">
            {` · ${result.width} × ${result.height} px`}
          </span>
        )}
        {` · ${formatZoom(current)}`}
      </p>
      {status && (
        <p className="flex shrink-0 items-center gap-2">
          <span
            aria-hidden="true"
            className={cn("bg-fg size-1.5", isRendering && "animate-pulse")}
          />
          {status}
        </p>
      )}
    </div>
  );
}
