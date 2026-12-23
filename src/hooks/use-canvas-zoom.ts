import { useSyncExternalStore } from "react";
import { useCanvasContext } from "@/contexts/canvas-context";
import { shownResult, useEditorState } from "@/contexts/editor-context";
import { renderSize } from "@/lib/editor/settings";
import { clampZoom, fitZoom, type Zoom } from "@/lib/editor/zoom";

/** Follows the device pixel ratio (browser zoom, moving to another screen). */
function subscribeToPixelRatio(onChange: () => void) {
  let media: MediaQueryList | null = null;
  const watch = () => {
    media?.removeEventListener("change", changed);
    media = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    media.addEventListener("change", changed);
  };
  const changed = () => {
    watch();
    onChange();
  };
  watch();
  return () => media?.removeEventListener("change", changed);
}

export function useDevicePixelRatio() {
  return useSyncExternalStore(
    subscribeToPixelRatio,
    () => window.devicePixelRatio || 1,
    () => 1,
  );
}

/**
 * The canvas zoom with what it is measured against: the newest render (or
 * the size the settings will render, before one arrives), the view and the
 * screen. `zoomTo` and `zoomBy` keep the point at the view's center in
 * place; "fit" also centers the image.
 */
export function useCanvasZoom() {
  const { zoom, setZoom, setPosition, view } = useCanvasContext();
  const state = useEditorState();
  const { source, settings } = state;
  const dpr = useDevicePixelRatio();
  // Every frame of an animation is laid out at the newest render's size:
  // while it renders again at another scale, frames still holding the older
  // render are stretched over the same rectangle instead of changing size.
  // An option being tried has its own size: with a seamless tile, it differs
  // by a few pixels.
  const newest = state.trying ? shownResult(state, 0) : state.result;
  const result = newest
    ? { width: newest.width, height: newest.height }
    : source
      ? renderSize(source.pixels, settings)
      : { width: 1, height: 1 };
  const fit = fitZoom(view, result, dpr);
  const current = zoom === "fit" ? fit : zoom;

  const zoomTo = (next: Zoom) => {
    if (next === "fit") {
      setZoom("fit");
      setPosition({ x: 0, y: 0 });
      return next;
    }
    const clamped = clampZoom(next, fit);
    const ratio = clamped / current;
    setZoom(clamped);
    setPosition((p) => ({ x: p.x * ratio, y: p.y * ratio }));
    return clamped;
  };

  return {
    zoom,
    /** The zoom as a number, "fit" resolved. */
    current,
    fit,
    result,
    dpr,
    zoomTo,
    zoomBy: (factor: number) => zoomTo(current * factor),
  };
}
