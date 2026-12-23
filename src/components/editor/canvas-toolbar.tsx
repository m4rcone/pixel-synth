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
  type LucideIcon,
} from "lucide-react";
import { useCanvasContext, type Compare } from "@/contexts/canvas-context";
import { useEditorState } from "@/contexts/editor-context";
import { useAnimationControls } from "@/hooks/use-animation-playback";
import { useCanvasZoom } from "@/hooks/use-canvas-zoom";
import { useEditorTexts } from "@/i18n/texts";
import {
  formatZoom,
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

type CanvasToolbarProps = {
  onStatusChange?: (message: string) => void;
};

/** The views, in the order they are offered. */
const VIEWS: { value: Compare; icon: LucideIcon }[] = [
  { value: "original", icon: ImageIcon },
  { value: "split", icon: Columns2 },
  { value: "result", icon: Grid3x3 },
];

export function CanvasToolbar({ onStatusChange }: CanvasToolbarProps) {
  const { status, result } = useEditorState();
  const { compare, setCompare } = useCanvasContext();
  const { compare: t } = useEditorTexts();

  return (
    // Sheets under the image, on its well: the view's controls (and an
    // animation's playback) belong to the image, not to the page.
    // On phones they sit close, to leave the room to the controls.
    <div className="flex flex-col items-center gap-2 px-3 pt-0.5 pb-2.5 sm:pt-2 sm:pb-5">
      <PlaybackBar onStatusChange={onStatusChange} />
      <div className="bg-raised shadow-panel flex max-w-full items-center gap-1 rounded-full p-1 sm:gap-1.5">
        <ZoomControls
          disabled={status === "empty"}
          onStatusChange={onStatusChange}
        />
        <span aria-hidden="true" className="bg-line h-5 w-px" />
        <Segmented
          label={t.label}
          value={compare}
          disabled={!result}
          className="w-auto"
          options={VIEWS.map(({ value, icon: Icon }) => ({
            value,
            // Icons on phones, where the toolbar is tight; words from sm.
            label: (
              <>
                <Icon aria-hidden="true" className="size-4 sm:hidden" />
                <span className="max-sm:sr-only">{t[value]}</span>
              </>
            ),
          }))}
          onChange={(next) => {
            setCompare(next);
            onStatusChange?.(t.says[next]);
          }}
        />
      </div>
    </div>
  );
}

/** Each with the key that sets it on the canvas. */
const ZOOM_CHOICES: { value: Zoom; key: string }[] = [
  { value: "fit", key: "0" },
  ...ZOOM_PRESETS.map((zoom) => ({ value: zoom, key: String(zoom) })),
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
  const { panel, zoom: t } = useEditorTexts();
  const [open, setOpen] = useState(false);
  const read = (zoom: number) => panel.readout(formatZoom(zoom));
  const announce = (next: Zoom) =>
    onStatusChange?.(next === "fit" ? t.fitted(read(fit)) : t.at(read(next)));

  return (
    <div className="flex items-center gap-0.5">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t.out}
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
            <span className="sr-only">{t.label}: </span>
            {/* From md the Fit button beside it says the rest. */}
            {zoom === "fit" && <span className="md:hidden">{t.fit} </span>}
            {read(current)}
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" aria-label={t.label} className="w-44 p-1">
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
                  {choice.value === "fit" ? t.fit : read(choice.value)}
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
        aria-label={t.in}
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
          {target === "fit" ? t.fit : read(target)}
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
  const { playback: t } = useEditorTexts();
  if (!animation) return null;
  const label = t.frame(frame + 1, count);

  return (
    <div className="bg-raised shadow-panel flex w-full max-w-md items-center gap-3 rounded-full p-1 pr-3">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={playing ? t.pause : t.play}
        onClick={() => {
          togglePlaying();
          onStatusChange?.(playing ? t.paused : t.playing);
        }}
      >
        {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
      </Button>
      <Slider
        aria-label={t.slider}
        aria-valuetext={label}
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
        {label}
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
  const { busy } = useEditorTexts();
  // An animation's progress bar says it already.
  if (!(isRendering || opening) || renderProgress) return null;
  return (
    <span
      aria-hidden="true"
      className="bg-raised shadow-panel text-label text-fg pointer-events-none absolute top-3 right-3 flex items-center gap-1.5 rounded-full py-1 pr-2.5 pl-2"
    >
      <LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none" />
      {opening ? busy.opening : busy.rendering}
    </span>
  );
}
