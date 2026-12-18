"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { Dispatch, SetStateAction, ReactNode } from "react";
import type { Zoom } from "@/lib/editor/zoom";

export type Point = { x: number; y: number };

/** What the canvas shows: the original, the result, or both, split. */
export type Compare = "original" | "split" | "result";

type CanvasContextValue = {
  /** Pan offset (CSS px) of the image's center from the view's center. */
  position: Point;
  setPosition: Dispatch<SetStateAction<Point>>;
  /**
   * See {@link Zoom}: device pixels per rendered pixel, or "fit". Change it
   * through `useCanvasZoom`, which knows the image.
   */
  zoom: Zoom;
  setZoom: Dispatch<SetStateAction<Zoom>>;
  /** The canvas's size in CSS pixels, as it last measured. */
  view: { width: number; height: number };
  setView: Dispatch<SetStateAction<{ width: number; height: number }>>;
  compare: Compare;
  setCompare: Dispatch<SetStateAction<Compare>>;
  /** Split view's divider position, 0–1 across the view. */
  split: number;
  setSplit: Dispatch<SetStateAction<number>>;
  /** Space held: the original shows until it is released. */
  peeking: boolean;
  setPeeking: Dispatch<SetStateAction<boolean>>;
  /** Fits and centers the image. */
  resetView: () => void;
  /** Shown frame of an animation (0 for a still image). */
  frame: number;
  setFrame: Dispatch<SetStateAction<number>>;
  /** Whether an animation is playing. */
  playing: boolean;
  setPlaying: Dispatch<SetStateAction<boolean>>;
};

const CanvasContext = createContext<CanvasContextValue | undefined>(undefined);

export function CanvasProvider({ children }: { children: ReactNode }) {
  const [position, setPosition] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<Zoom>("fit");
  const [view, setView] = useState({ width: 0, height: 0 });
  const [compare, setCompare] = useState<Compare>("result");
  const [split, setSplit] = useState(0.5);
  const [peeking, setPeeking] = useState(false);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  // Stable, so callers can keep it in their own callbacks.
  const resetView = useCallback(() => {
    setZoom("fit");
    setPosition({ x: 0, y: 0 });
  }, []);

  const value = useMemo(
    () => ({
      position,
      setPosition,
      zoom,
      setZoom,
      view,
      setView,
      compare,
      setCompare,
      split,
      setSplit,
      peeking,
      setPeeking,
      resetView,
      frame,
      setFrame,
      playing,
      setPlaying,
    }),
    [position, zoom, view, compare, split, peeking, frame, playing, resetView],
  );

  return (
    <CanvasContext.Provider value={value}>{children}</CanvasContext.Provider>
  );
}

export function useCanvasContext() {
  const context = useContext(CanvasContext);
  if (!context) {
    throw new Error("useCanvasContext must be used within a CanvasProvider");
  }
  return context;
}
