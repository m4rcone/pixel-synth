"use client";

import {
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import {
  FlipHorizontal2,
  FlipVertical2,
  RotateCcwSquare,
  RotateCwSquare,
} from "lucide-react";
import { useCanvasContext } from "@/contexts/canvas-context";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useDevicePixelRatio } from "@/hooks/use-canvas-zoom";
import { useLiveText } from "@/hooks/use-live-text";
import { turnedSize, type Crop } from "@/lib/editor/crop";
import {
  fitRatio,
  flipCrop,
  isWhole,
  MIN_CROP,
  moveCrop,
  RATIOS,
  ratioOf,
  resizeCrop,
  turnCrop,
  turnedRatio,
  wholeImage,
  type Handle,
  type Ratio,
} from "@/lib/editor/crop-frame";
import { drawPart } from "@/lib/editor/draw-part";
import { openedImage } from "@/lib/editor/load-image";
import {
  AlertDialog,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { WindowDialogContent } from "@/components/ui/window-dialog";
import { cn } from "@/lib/utils";
import { iconButton } from "./history-buttons";

/**
 * Room around the image for its frame's handles, in CSS pixels: at the sides,
 * clear of the edges a phone swipes back from.
 */
const MARGIN = { x: 28, y: 16 };
/** The shortest side a drag leaves on screen, so the frame can be held. */
const HOLD = 48;

const ARROWS: Partial<Record<string, [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const SIDES = [-1, 0, 1] as const;
/** Each side first, then the corners over their ends. */
const HANDLES = SIDES.flatMap((y) => SIDES.map((x): Handle => ({ x, y })))
  .filter(({ x, y }) => x || y)
  .sort((a, b) => Math.abs(a.x * a.y) - Math.abs(b.x * b.y));

/**
 * Crops, turns and mirrors the image, in a window of its own: on a phone the
 * editor's canvas is too small to do it with a finger. It works on the image
 * as it was opened, so a crop can be changed, or taken back, at any time.
 */
export function CropDialog({
  open,
  onClose,
  returnFocus,
}: {
  open: boolean;
  onClose: () => void;
  returnFocus: RefObject<HTMLElement | null>;
}) {
  const frame = useRef<HTMLDivElement>(null);
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onClose()}>
      <WindowDialogContent
        className="group/crop"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          frame.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocus.current?.focus();
        }}
      >
        <CropTool frame={frame} onClose={onClose} />
      </WindowDialogContent>
    </AlertDialog>
  );
}

function CropTool({
  frame,
  onClose,
}: {
  frame: RefObject<HTMLDivElement | null>;
  onClose: () => void;
}) {
  const state = useEditorState();
  const { crop } = useEditorActions();
  const canvas = useCanvasContext();
  // What it opened on, until it is gone: the crop applied must not show in
  // it on its way out.
  const [{ image, bitmap, from }] = useState(() => {
    const source = state.source!;
    const image = openedImage(source);
    return {
      image,
      bitmap: image.animation?.bitmaps[canvas.frame] ?? image.bitmap,
      from: source.part?.crop ?? wholeImage(image.pixels),
    };
  });
  const size = image.pixels;
  const [draft, setDraft] = useState<Crop>(from);
  const [ratio, setRatio] = useState<Ratio>("free");
  const changed = !isWhole(draft, size);

  // An animation waits behind it, on the frame it shows.
  const { playing, setPlaying } = canvas;
  const [wasPlaying] = useState(playing);
  useEffect(() => {
    if (!wasPlaying) return;
    setPlaying(false);
    return () => setPlaying(true);
  }, [wasPlaying, setPlaying]);

  // Its size and its place, once it settles: not at each step of a drag.
  const said = useLiveText(
    `${draft.width} by ${draft.height} pixels, ${draft.x} from the left and ${draft.y} from the top`,
    false,
  );

  const apply = () => {
    crop(image, changed ? draft : null);
    onClose();
  };
  const turn = (clockwise: boolean) => {
    setDraft((draft) => turnCrop(draft, size, clockwise));
    setRatio(turnedRatio);
  };

  return (
    <>
      <div className="border-line bg-surface flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:px-4">
        <AlertDialogTitle className="text-section min-w-0 flex-1 truncate">
          Crop and rotate
        </AlertDialogTitle>
        <AlertDialogDescription className="sr-only">
          Drag the frame, its sides or its corners. With the keyboard, the arrow
          keys move the frame, Shift and the arrow keys resize it, and Enter
          applies the crop.
        </AlertDialogDescription>
        <Button
          variant="ghost"
          size="sm"
          aria-disabled={!changed}
          className="aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-transparent"
          onClick={() => {
            setDraft(wholeImage(size));
            setRatio("free");
          }}
        >
          Reset
        </Button>
        <Button variant="quiet" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" onClick={apply}>
          Apply
        </Button>
      </div>

      <CropStage
        frame={frame}
        bitmap={bitmap}
        draft={draft}
        ratio={ratioOf(ratio, draft, size)}
        onChange={setDraft}
        onApply={apply}
      />

      <div className="short:flex-row short:justify-center short:gap-4 short:pb-3 flex flex-col items-center gap-2 px-3 pt-1 pb-3 sm:pb-5">
        <div className="text-readout text-fg-muted flex h-5 items-center gap-3">
          <span aria-hidden="true">
            {draft.width} × {draft.height}
          </span>
          <span aria-live="polite" className="sr-only">
            <span key={said.key}>{said.text}</span>
          </span>
          {/* For who sees the keyboard's focus on the frame. */}
          <span
            aria-hidden="true"
            className="text-hint not-short:sm:group-has-[.crop-frame:focus-visible]/crop:inline hidden font-sans"
          >
            Arrow keys move the frame, with Shift they resize it
          </span>
        </div>
        <div className="bg-raised shadow-panel flex max-w-full items-center gap-0.5 rounded-full p-1">
          <ToolButton label="Rotate left" onClick={() => turn(false)}>
            <RotateCcwSquare />
          </ToolButton>
          <ToolButton label="Rotate right" onClick={() => turn(true)}>
            <RotateCwSquare />
          </ToolButton>
          <Divider />
          <ToolButton
            label="Flip horizontal"
            onClick={() => setDraft((draft) => flipCrop(draft, size, true))}
          >
            <FlipHorizontal2 />
          </ToolButton>
          <ToolButton
            label="Flip vertical"
            onClick={() => setDraft((draft) => flipCrop(draft, size, false))}
          >
            <FlipVertical2 />
          </ToolButton>
          <Divider />
          <Select
            value={ratio}
            onValueChange={(value: Ratio) => {
              setRatio(value);
              const next = ratioOf(value, draft, size);
              if (next) setDraft(fitRatio(draft, size, next));
            }}
          >
            <SelectTrigger
              size="sm"
              aria-label="Proportions"
              className="rounded-full border-transparent"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {RATIOS.map((ratio) => (
                <SelectItem key={ratio} value={ratio}>
                  {ratio === "free"
                    ? "Free"
                    : ratio === "original"
                      ? "Original"
                      : ratio}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </>
  );
}

const Divider = () => (
  <span aria-hidden="true" className="bg-line mx-1 h-5 w-px shrink-0" />
);

function ToolButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(iconButton, "[&_svg]:size-4.5")}
    >
      {children}
    </button>
  );
}

/** The whole image as turned, and the frame of what the crop leaves of it. */
function CropStage({
  frame,
  bitmap,
  draft,
  ratio,
  onChange,
  onApply,
}: {
  frame: RefObject<HTMLDivElement | null>;
  bitmap: ImageBitmap;
  draft: Crop;
  ratio: number | null;
  onChange: (crop: Crop) => void;
  onApply: () => void;
}) {
  const { turns, mirrored } = draft;
  const size = { width: bitmap.width, height: bitmap.height };
  const turned = turnedSize(size, turns);
  const dpr = useDevicePixelRatio();

  const stage = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = stage.current!;
    const measure = () =>
      setRoom({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // As on the editor's canvas: a small image grows in whole steps, a large
  // one shrinks to fit. In device pixels, on whole ones.
  const fit =
    Math.min(
      Math.max(1, room.width - 2 * MARGIN.x) / turned.width,
      Math.max(1, room.height - 2 * MARGIN.y) / turned.height,
    ) * dpr;
  const zoom = fit < 1 ? fit : Math.floor(fit);
  const width = Math.max(1, Math.round(turned.width * zoom));
  const height = Math.max(1, Math.round(turned.height * zoom));
  const left = Math.round((room.width * dpr - width) / 2) / dpr;
  const top = Math.round((room.height * dpr - height) / 2) / dpr;
  /** CSS pixels to a pixel of the image. */
  const scale = zoom / dpr;

  const picture = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = picture.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = width;
    canvas.height = height;
    const all = { turns, mirrored, x: 0, y: 0 };
    const { width: across, height: down } = turnedSize(bitmap, turns);
    ctx.imageSmoothingEnabled = width < across;
    ctx.imageSmoothingQuality = "high";
    drawPart(
      ctx,
      bitmap,
      { ...all, width: across, height: down },
      { left: 0, top: 0, width, height },
    );
  }, [bitmap, turns, mirrored, width, height]);

  /** The drag under way: where it began, and what it holds of the frame. */
  const drag = useRef<{
    pointer: number;
    x: number;
    y: number;
    crop: Crop;
    handle: Handle | null;
  } | null>(null);
  const [dragging, setDragging] = useState(false);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || drag.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const held = (event.target as Element).closest<HTMLElement>("[data-x]");
    drag.current = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      crop: draft,
      handle: held && {
        x: Number(held.dataset.x) as Handle["x"],
        y: Number(held.dataset.y) as Handle["y"],
      },
    };
    setDragging(true);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    const { x, y, crop, handle } = drag.current;
    // From where it began, not from the last move: no rounding adds up.
    const dx = (event.clientX - x) / scale;
    const dy = (event.clientY - y) / scale;
    const least = Math.max(MIN_CROP, Math.ceil(HOLD / scale));
    onChange(
      handle
        ? resizeCrop(crop, size, handle, [dx, dy], ratio, least)
        : moveCrop(crop, size, dx, dy),
    );
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Enter" && !event.repeat) {
      event.preventDefault();
      onApply();
      return;
    }
    const way = ARROWS[event.key];
    if (!way) return;
    event.preventDefault();
    // A hundredth of the image, or in a small one, a pixel.
    const step = Math.max(
      1,
      Math.round(Math.max(size.width, size.height) / 100),
    );
    const [dx, dy] = way;
    const by: [number, number] = [dx * step, dy * step];
    // Resized from the right and the bottom, the other two sides stay.
    const handle: Handle = { x: dx ? 1 : 0, y: dy ? 1 : 0 };
    onChange(
      event.shiftKey
        ? resizeCrop(draft, size, handle, by, ratio)
        : moveCrop(draft, size, ...by),
    );
  }

  return (
    <div
      ref={stage}
      className="relative min-h-0 flex-1 touch-none overflow-hidden select-none"
    >
      <canvas
        ref={picture}
        aria-hidden="true"
        className="bg-checker absolute"
        style={{ left, top, width: width / dpr, height: height / dpr }}
      />
      {/* Moved and resized with the pointer and the keyboard. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={frame}
        role="application"
        aria-roledescription="crop frame"
        aria-label={`Frame, ${draft.width} by ${draft.height}`}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        data-dragging={dragging || undefined}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="group/frame crop-frame absolute cursor-move"
        style={{
          left: left + draft.x * scale,
          top: top + draft.y * scale,
          width: draft.width * scale,
          height: draft.height * scale,
        }}
      >
        {/* Thirds, while it moves. */}
        <span
          aria-hidden="true"
          className="border-fg/50 absolute inset-x-1/3 inset-y-0 border-x opacity-0 transition-opacity group-focus-visible/frame:opacity-100 group-data-dragging/frame:opacity-100"
        />
        <span
          aria-hidden="true"
          className="border-fg/50 absolute inset-x-0 inset-y-1/3 border-y opacity-0 transition-opacity group-focus-visible/frame:opacity-100 group-data-dragging/frame:opacity-100"
        />
        {HANDLES.map(({ x, y }) => (
          <span
            key={`${x} ${y}`}
            aria-hidden="true"
            data-x={x}
            data-y={y}
            className={cn(
              "absolute",
              x && y
                ? "size-11 -translate-1/2"
                : x
                  ? "inset-y-0 w-6 -translate-x-1/2 cursor-ew-resize"
                  : "inset-x-0 h-6 -translate-y-1/2 cursor-ns-resize",
              x && y && (x === y ? "cursor-nwse-resize" : "cursor-nesw-resize"),
              x && (x < 0 ? "left-0" : "left-full"),
              y && (y < 0 ? "top-0" : "top-full"),
            )}
          >
            {!!x && !!y && (
              <span
                className={cn(
                  "border-fg absolute size-4.5",
                  x < 0
                    ? "left-1/2 -ml-0.5 border-l-3"
                    : "right-1/2 -mr-0.5 border-r-3",
                  y < 0
                    ? "top-1/2 -mt-0.5 border-t-3"
                    : "bottom-1/2 -mb-0.5 border-b-3",
                )}
              />
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
