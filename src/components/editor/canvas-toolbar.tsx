"use client";

import { useState } from "react";
import {
  Columns2,
  Grid3x3,
  ImageIcon,
  LoaderCircle,
  Pause,
  Play,
  ZoomIn,
  ZoomOut,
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
import { cn } from "@/lib/utils";
import { SaveButton } from "./save-button";

type CanvasToolbarProps = {
  onStatusChange?: (message: string) => void;
};

const COMPARE_MESSAGES: Record<Compare, string> = {
  original: "Showing original image.",
  split: "Split view on. Original on the left, result on the right.",
  result: "Showing processed image.",
};

export function CanvasToolbar({ onStatusChange }: CanvasToolbarProps) {
  const { status, result, isRendering, opening } = useEditorState();
  const { compare, setCompare } = useCanvasContext();

  return (
    // A container: the toolbar is as wide as the canvas column, not the
    // screen (the control panel takes a side from lg).
    <div className="border-line @container border-t">
      <PlaybackBar onStatusChange={onStatusChange} />
      <div className="flex min-h-14 items-center justify-between gap-2 px-4 lg:px-3">
        <div className="flex items-center gap-3">
          <ZoomControls
            disabled={status === "empty"}
            onStatusChange={onStatusChange}
          />
          {/* Announced separately by the page's live region. */}
          {(isRendering || opening) && (
            <span
              aria-hidden="true"
              className="text-label text-safelight flex items-center gap-1.5"
            >
              <LoaderCircle className="size-3.5 animate-spin" />
              {/* The word only where the row has room for it: shown during
                  each render, it would push Compare and Save aside. */}
              <span className="hidden @2xl:inline">
                {opening ? "Opening" : "Processing"}
              </span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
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
          <SaveButton />
        </div>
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
    <div className="flex items-center gap-1">
      <Button
        variant="outline"
        size="icon"
        aria-label="Zoom out"
        disabled={disabled}
        className="max-sm:hidden"
        onClick={() => announce(zoomBy(1 / ZOOM_STEP))}
      >
        <ZoomOut aria-hidden="true" />
      </Button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            className="text-readout text-paper-dim hover:text-paper-hot focus-visible:ring-safelight border-input h-9 min-w-20 border px-2 tabular-nums transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-45"
          >
            <span className="sr-only">Zoom: </span>
            {readout}
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" aria-label="Zoom" className="w-44 p-1">
          <ul className="flex flex-col">
            {ZOOM_CHOICES.map((choice) => (
              <li key={choice.key}>
                <button
                  type="button"
                  aria-pressed={zoom === choice.value}
                  onClick={() => {
                    announce(zoomTo(choice.value));
                    setOpen(false);
                  }}
                  className={cn(
                    "focus-visible:ring-safelight flex w-full items-center justify-between px-3 py-2 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset",
                    zoom === choice.value
                      ? "bg-paper text-ink"
                      : "text-paper-dim hover:text-paper-hot",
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
        variant="outline"
        size="icon"
        aria-label="Zoom in"
        disabled={disabled}
        className="max-sm:hidden"
        onClick={() => announce(zoomBy(ZOOM_STEP))}
      >
        <ZoomIn aria-hidden="true" />
      </Button>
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
    <div className="border-line flex items-center gap-3 border-b px-4 py-2 lg:px-3">
      <Button
        variant="outline"
        size="icon"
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
      <span className="text-readout text-paper-dim shrink-0 tabular-nums">
        {frameLabel(frame, count)}
      </span>
    </div>
  );
}
