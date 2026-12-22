"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useCanvasContext, type Point } from "@/contexts/canvas-context";
import { shownResult, useEditorState } from "@/contexts/editor-context";
import {
  frameLabel,
  useAnimationControls,
  useAnimationPlayback,
} from "@/hooks/use-animation-playback";
import { useCanvasZoom } from "@/hooks/use-canvas-zoom";
import { drawPart } from "@/lib/editor/draw-part";
import {
  canvasSide,
  clampPosition,
  formatZoom,
  placeImage,
  rescalePosition,
  wheelZoom,
  zoomAround,
  ZOOM_PRESETS,
  ZOOM_STEP,
} from "@/lib/editor/zoom";

const chip = "bg-surface/85 text-section text-fg px-2 py-1";

/** The canvas element's id, to move focus to it. */
export const CANVAS_ID = "editor-canvas";

type CanvasProps = {
  onStatusChange?: (message: string) => void;
};

const PAN_STEP = 25;
const LARGE_PAN_STEP = 100;
/** Distance in px within which a press grabs the split divider. */
const DIVIDER_GRAB = 16;
const SPLIT_STEP = 0.05;
/** Checkerboard behind transparent pixels: cell size (CSS px) and shades. */
const CHECKER_CELL = 8;
// Neutral grays, like the image well: no tint over the user's colors. The
// gallery's `bg-checker` draws the same (--checker-light, --checker-dark).
const CHECKER_SHADES = ["#303030", "#1a1a1a"];

/**
 * A browser or system shortcut, which the canvas leaves alone: Cmd/Ctrl+1
 * to 8 switch tabs, Cmd/Ctrl+0 and Cmd/Ctrl+minus zoom the page, Cmd+[ goes
 * back, and on Windows and Linux Alt+digit switches tabs and Alt+arrows go
 * back and forward. AltGr, or Option on a Mac, types the brackets on some
 * layouts: those still move the divider.
 */
function isShortcut(event: KeyboardEvent) {
  if (event.getModifierState("AltGraph")) return false;
  if (event.ctrlKey || event.metaKey) return true;
  return event.altKey && event.key !== "[" && event.key !== "]";
}

let checkerTile: HTMLCanvasElement | null = null;
/** The checkerboard, its cells {@link CHECKER_CELL} CSS px on this screen. */
function checkerPattern(ctx: CanvasRenderingContext2D, dpr: number) {
  const cell = Math.max(1, Math.round(CHECKER_CELL * dpr));
  if (checkerTile?.width !== cell * 2) {
    checkerTile = document.createElement("canvas");
    checkerTile.width = checkerTile.height = cell * 2;
    const tile = checkerTile.getContext("2d")!;
    tile.fillStyle = CHECKER_SHADES[0];
    tile.fillRect(0, 0, cell * 2, cell * 2);
    tile.fillStyle = CHECKER_SHADES[1];
    tile.fillRect(0, 0, cell, cell);
    tile.fillRect(cell, cell, cell, cell);
  }
  return ctx.createPattern(checkerTile, "repeat");
}

/**
 * Copies of a tile the canvas draws one by one, at most: past that the tile
 * is small on screen, and is scaled once and laid as a pattern.
 */
const DRAWN_COPIES = 64;

let scaledTile: {
  bitmap: ImageBitmap;
  smooth: boolean;
  canvas: HTMLCanvasElement;
} | null = null;
/** A tile at the size it is shown, kept while the same one is on screen. */
function scaleTile(
  bitmap: ImageBitmap,
  width: number,
  height: number,
  smooth: boolean,
) {
  if (
    scaledTile?.bitmap !== bitmap ||
    scaledTile.smooth !== smooth ||
    scaledTile.canvas.width !== width ||
    scaledTile.canvas.height !== height
  ) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = smooth;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);
    scaledTile = { bitmap, smooth, canvas };
  }
  return scaledTile.canvas;
}

/**
 * Pan/zoom viewport for the editor image. The zoom counts screen pixels per
 * rendered pixel (see `useCanvasZoom`); `position` is the pan offset from
 * the centered placement, never so far that the image leaves the view. The
 * image is drawn on whole device pixels and enlarged nearest-neighbor, so
 * dither patterns stay crisp and 1:1 is exact.
 * A seamless tile fills the view with its repeats, so its seams can be seen
 * (or not).
 */
export function Canvas({ onStatusChange }: CanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointers = useRef(new Map<number, Point>());
  /** How far apart the two fingers of a pinch are, and their middle. */
  const pinch = useRef<(Point & { distance: number }) | null>(null);
  const draggingDivider = useRef(false);

  const {
    position: panned,
    setPosition,
    setZoom,
    view,
    setView,
    resetView,
    compare,
    split,
    setSplit,
    peeking,
  } = useCanvasContext();
  const {
    zoom: zoomSetting,
    current: zoom,
    fit,
    result: resultSize,
    dpr,
    zoomTo,
    zoomBy,
  } = useCanvasZoom();
  // The canvas's size in device pixels as the browser snaps it, where the
  // browser tells (see `canvasSide`): a backing store of exactly that size
  // is shown without resampling, so 1:1 stays exact at fractional ratios
  // (browser zoom).
  const [deviceSize, setDeviceSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const state = useEditorState();
  const { source, result } = state;
  useAnimationPlayback();
  const {
    animation,
    count,
    frame: frameIndex,
    playing,
    togglePlaying,
    step: stepFrame,
  } = useAnimationControls();
  // The shown frame, before and after.
  const original = animation ? animation.bitmaps[frameIndex] : source?.bitmap;
  const crop = source?.part?.crop;
  // While a control is dragged, a quick preview stands in for it.
  const processed = shownResult(state, frameIndex);
  // Space held shows the original whatever the comparison.
  const splitting = compare === "split" && !peeking && !!result && !!source;
  const showsResult =
    !peeking && compare !== "original" && !!processed && !splitting;
  const image = splitting
    ? (processed ?? original)
    : (showsResult ? processed : original) || null;
  // A tile is shown the way it will be used: repeated.
  const repeats = showsResult && state.settings.tile !== "off";
  // Whatever moved it (a drag, a zoom, a smaller view), some of the image
  // stays in sight. A tile fills the view wherever it is.
  const keepInView = (at: Point, atZoom: number) =>
    repeats ? at : clampPosition(at, atZoom, resultSize, view, dpr);
  const { x: panX, y: panY } = keepInView(panned, zoom);

  useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;
    const observer = new ResizeObserver((entries) => {
      // Drawn at the new size before the browser paints it: a frame late,
      // the old drawing would show stretched, all along the panel's slide.
      flushSync(() => {
        for (const entry of entries) {
          if (entry.target === canvas) {
            const box = entry.devicePixelContentBoxSize?.[0];
            if (box) {
              setDeviceSize({ width: box.inlineSize, height: box.blockSize });
            }
          } else {
            const { width, height } = entry.contentRect;
            setView({ width, height });
          }
        }
      });
    });
    observer.observe(el);
    try {
      observer.observe(canvas, { box: "device-pixel-content-box" });
    } catch {
      // Not supported: the size is rounded from the CSS size.
    }
    return () => observer.disconnect();
  }, [setView]);

  const { width: resultWidth, height: resultHeight } = resultSize;

  // At a set zoom, a render of another size (another processing scale, or
  // its undo) keeps the point of the image at the view's center in place.
  const laidOut = useRef(resultSize);
  useLayoutEffect(() => {
    const previous = laidOut.current;
    laidOut.current = resultSize;
    if (zoomSetting === "fit") return;
    if (
      previous.width === resultSize.width &&
      previous.height === resultSize.height
    ) {
      return;
    }
    setPosition((p) => rescalePosition(p, previous, resultSize));
    // The size, not the object rebuilt on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultSize.width, resultSize.height, zoomSetting, setPosition]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    // Resizing reallocates the backing store: only when the size changes,
    // not on every pan or animation frame.
    const pixelWidth = canvasSide(view.width, dpr, deviceSize?.width);
    const pixelHeight = canvasSide(view.height, dpr, deviceSize?.height);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    // The image is placed in device pixels, on whole ones.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pixelWidth, pixelHeight);
    if (!image) return;

    // The original is laid over the result's rectangle, so switching
    // between them and the split view line up exactly.
    const { left, top, width, height } = placeImage(
      zoom,
      { width: resultWidth, height: resultHeight },
      { width: pixelWidth, height: pixelHeight },
      { x: panX, y: panY },
      dpr,
    );
    // Smooth only when shrinking (in device pixels); enlarged pixels stay
    // crisp. A checkerboard shows through transparent pixels.
    const draw = (bitmap: ImageBitmap) => {
      // The original is all of the image: only its part shows.
      const part = bitmap === original ? crop : undefined;
      const checker = checkerPattern(ctx, dpr);
      if (checker) {
        ctx.fillStyle = checker;
        ctx.fillRect(left, top, width, height);
      }
      ctx.imageSmoothingEnabled = width < (part ?? bitmap).width;
      ctx.imageSmoothingQuality = "high";
      drawPart(ctx, bitmap, part, { left, top, width, height });
    };
    // A tile's copies are all the same pixels, each on whole device pixels:
    // no seam is the canvas's own.
    const drawRepeated = (bitmap: ImageBitmap) => {
      const tileWidth = Math.max(1, Math.round(width));
      const tileHeight = Math.max(1, Math.round(height));
      const checker = checkerPattern(ctx, dpr);
      if (checker) {
        ctx.fillStyle = checker;
        ctx.fillRect(0, 0, pixelWidth, pixelHeight);
      }
      const smooth = tileWidth < bitmap.width;
      ctx.imageSmoothingEnabled = smooth;
      ctx.imageSmoothingQuality = "high";
      // The first copy that reaches into the view, from the top left.
      const startX = left - Math.ceil(left / tileWidth) * tileWidth;
      const startY = top - Math.ceil(top / tileHeight) * tileHeight;
      const copies =
        Math.ceil((pixelWidth - startX) / tileWidth) *
        Math.ceil((pixelHeight - startY) / tileHeight);
      if (copies <= DRAWN_COPIES) {
        for (let y = startY; y < pixelHeight; y += tileHeight) {
          for (let x = startX; x < pixelWidth; x += tileWidth) {
            ctx.drawImage(bitmap, x, y, tileWidth, tileHeight);
          }
        }
        return;
      }
      const pattern = ctx.createPattern(
        scaleTile(bitmap, tileWidth, tileHeight, smooth),
        "repeat",
      );
      if (!pattern) return;
      ctx.save();
      // A pattern starts at the origin: moved to the first copy's corner.
      ctx.translate(startX, startY);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, pixelWidth - startX, pixelHeight - startY);
      ctx.restore();
    };
    if (repeats) drawRepeated(image);
    else draw(image);

    if (splitting && original) {
      // Original on the left of the divider, processed on the right.
      const dividerX = Math.round(pixelWidth * split);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, dividerX, pixelHeight);
      ctx.clip();
      ctx.clearRect(0, 0, dividerX, pixelHeight);
      draw(original);
      ctx.restore();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // An ink divider with a round grip, edged in paper so both show on
      // black and on white.
      const styles = getComputedStyle(canvas);
      const sheet = styles.getPropertyValue("--fg");
      const board = styles.getPropertyValue("--surface");
      const x = dividerX / dpr;
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = sheet;
      ctx.fillRect(x - 0.5, 0, 1, view.height);
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(x, view.height / 2, 7, 0, Math.PI * 2);
      ctx.fillStyle = sheet;
      ctx.fill();
      ctx.strokeStyle = board;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }, [
    image,
    view,
    deviceSize,
    dpr,
    zoom,
    resultWidth,
    resultHeight,
    panX,
    panY,
    splitting,
    split,
    original,
    crop,
    repeats,
  ]);

  // Where the next event of a gesture starts from: several can come before
  // React renders the first (both fingers of a pinch move within a frame),
  // so each one starts from what the last one left, not from what is drawn.
  const live = useRef({ zoom, position: { x: panX, y: panY } });
  useLayoutEffect(() => {
    live.current = { zoom, position: { x: panX, y: panY } };
  });

  /** Pans by a distance; where the image ends up, kept in the view. */
  function panBy(dx: number, dy: number) {
    const { zoom, position } = live.current;
    const next = keepInView({ x: position.x + dx, y: position.y + dy }, zoom);
    live.current = { zoom, position: next };
    setPosition(next);
    return next;
  }

  /** Zooms by `factor`, what is at `from` in the view going to `to`. */
  function zoomFrom(factor: number, from: Point, to = from) {
    const next = zoomAround(live.current, factor, { view, fit, from, to });
    next.position = keepInView(next.position, next.zoom);
    live.current = next;
    setZoom(next.zoom);
    setPosition(next.position);
  }

  // Wheel listeners must be non-passive to prevent page scroll.
  const zoomFromRef = useRef(zoomFrom);
  useEffect(() => {
    zoomFromRef.current = zoomFrom;
  });
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      // A sideways scroll too, though it doesn't zoom: over the image it
      // must not take the browser back a page.
      event.preventDefault();
      const factor = wheelZoom(event);
      if (factor === 1) return;
      const rect = el.getBoundingClientRect();
      zoomFromRef.current(factor, {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  /** The two fingers on the canvas, as a pinch; null with one, or more. */
  function measurePinch(rect: DOMRect) {
    if (pointers.current.size !== 2) return null;
    const [a, b] = [...pointers.current.values()];
    return {
      distance: Math.hypot(a.x - b.x, a.y - b.y),
      x: (a.x + b.x) / 2 - rect.left,
      y: (a.y + b.y) / 2 - rect.top,
    };
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = event.currentTarget.getBoundingClientRect();
    draggingDivider.current =
      splitting &&
      Math.abs(event.clientX - rect.left - view.width * split) <= DIVIDER_GRAB;
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    pinch.current = measurePinch(rect);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const current = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, current);

    if (draggingDivider.current) {
      const rect = event.currentTarget.getBoundingClientRect();
      setSplit(Math.min(1, Math.max(0, (current.x - rect.left) / rect.width)));
      return;
    }

    if (pointers.current.size === 2) {
      // The image follows the fingers: it grows as they spread, and what is
      // under their middle stays there.
      const before = pinch.current;
      const now = measurePinch(event.currentTarget.getBoundingClientRect())!;
      pinch.current = now;
      if (before?.distance && now.distance) {
        zoomFrom(now.distance / before.distance, before, now);
      }
      return;
    }

    if (pointers.current.size === 1) {
      panBy(current.x - previous.x, current.y - previous.y);
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    pinch.current = measurePinch(event.currentTarget.getBoundingClientRect());
    draggingDivider.current = false;
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (isShortcut(event)) return;
    const step = event.shiftKey ? LARGE_PAN_STEP : PAN_STEP;
    const pan = (dx: number, dy: number, direction: string) => {
      const from = live.current.position;
      const to = panBy(dx, dy);
      const moved = to.x !== from.x || to.y !== from.y;
      onStatusChange?.(
        moved
          ? `Canvas panned ${direction}.`
          : "The image is at the edge of the view.",
      );
    };
    const zoomed = (next: number | "fit") =>
      onStatusChange?.(
        next === "fit"
          ? `Zoom to fit, ${formatZoom(fit)}.`
          : `Zoom ${formatZoom(next)}.`,
      );

    switch (event.key) {
      case "ArrowUp":
        pan(0, -step, "up");
        break;
      case "ArrowRight":
        pan(step, 0, "right");
        break;
      case "ArrowDown":
        pan(0, step, "down");
        break;
      case "ArrowLeft":
        pan(-step, 0, "left");
        break;
      case "+":
      case "=":
        zoomed(zoomBy(ZOOM_STEP));
        break;
      case "-":
        zoomed(zoomBy(1 / ZOOM_STEP));
        break;
      case "0":
        resetView();
        zoomed("fit");
        break;
      case "1":
      case "2":
      case "4":
      case "8":
        zoomed(zoomTo(Number(event.key) as (typeof ZOOM_PRESETS)[number]));
        break;
      case ",":
      case ".": {
        if (!animation) return;
        const next = stepFrame(event.key === "." ? 1 : -1);
        onStatusChange?.(`${frameLabel(next, count)}.`);
        break;
      }
      case "k":
      case "K":
        if (!animation) return;
        togglePlaying();
        onStatusChange?.(playing ? "Animation paused." : "Animation playing.");
        break;
      case "[":
      case "]": {
        if (!splitting) return;
        const next = Math.min(
          1,
          Math.max(0, split + (event.key === "]" ? SPLIT_STEP : -SPLIT_STEP)),
        );
        setSplit(next);
        onStatusChange?.(`Divider at ${Math.round(next * 100)}%.`);
        break;
      }
      default:
        return;
    }
    event.preventDefault();
  }

  return (
    // A custom keyboard- and pointer-operated image workspace.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={containerRef}
      id={CANVAS_ID}
      role="application"
      aria-roledescription="interactive image canvas"
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      aria-label={
        splitting
          ? "Split comparison canvas, original on the left"
          : repeats
            ? "Processed image canvas, repeated as a tile"
            : showsResult
              ? "Processed image canvas"
              : "Original image canvas"
      }
      aria-describedby="canvas-keyboard-instructions"
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="focus-visible:ring-focus h-canvas relative min-w-0 cursor-grab touch-none overflow-hidden select-none focus-visible:ring-2 focus-visible:outline-hidden focus-visible:ring-inset active:cursor-grabbing"
    >
      <p id="canvas-keyboard-instructions" className="sr-only">
        Interactive image preview. Use arrow keys to pan, Shift plus arrow keys
        to pan farther, plus or equals to zoom in and minus to zoom out. 0 fits
        the image in the view; 1 shows it 1:1, one processed pixel per screen
        pixel, and 2, 4 and 8 enlarge it that many times. Hold Space to see the
        original. In split view, the left and right square brackets move the
        divider.
        {animation &&
          " In an animation, comma and period step one frame back or forward, and K plays or pauses."}
      </p>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 size-full"
      />
      {/* What each side shows, in the corners of the view. */}
      {(splitting || (peeking && !!original)) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-between"
        >
          <span className={chip}>Original</span>
          {splitting && <span className={chip}>Result</span>}
        </div>
      )}
    </div>
  );
}
