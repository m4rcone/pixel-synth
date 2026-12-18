"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { useToast } from "@/components/ui/toast";
import { useCanvasContext } from "@/contexts/canvas-context";
import { openLatest } from "@/contexts/open-latest";
import { prefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import {
  EMPTY_HISTORY,
  pushHistory,
  redoHistory,
  sameValue,
  undoHistory,
  type History,
} from "@/lib/editor/history";
import { loadImageFile, type SourceImage } from "@/lib/editor/load-image";
import { HEX_COLOR, type Pixels } from "@/lib/editor/pixels";
import { RenderCancelledError, RenderClient } from "@/lib/editor/render-client";
import { DEFAULT_SETTINGS, type EditorSettings } from "@/lib/editor/settings";
import { track } from "@/lib/track";

/**
 * - `empty`: no image loaded.
 * - `ready`: image loaded and rendered on arrival; every committed setting
 *   change re-renders.
 */
export type EditorStatus = "empty" | "ready";

type EditorState = {
  status: EditorStatus;
  source: SourceImage | null;
  /**
   * Rendered image at native resolution (smaller than the source when
   * scaled). For an animation, the frame `resultIndex`.
   */
  result: ImageBitmap | null;
  /** Frame of an animation that `result` shows. */
  resultIndex: number;
  /**
   * Every rendered frame of a dithered animation, filled in as the frames
   * arrive (a frame keeps its previous render until then, or is null).
   */
  resultFrames: (ImageBitmap | null)[] | null;
  /** Colors the last palette render used (resolves "From image"). */
  resultPalette: string[] | null;
  /**
   * Settings `result` was rendered with, and each of `resultFrames`. Older
   * than `settings` while a newer render runs or after one failed (see
   * {@link isFrameCurrent}).
   */
  resultSettings: EditorSettings | null;
  frameSettings: (EditorSettings | null)[] | null;
  settings: EditorSettings;
  /**
   * Settings as of the last commit: what undo steps back from. `settings`
   * runs ahead of it while a control is dragged.
   */
  committed: EditorSettings;
  /** Committed settings to undo and redo, for the image loaded. */
  history: History<EditorSettings>;
  isRendering: boolean;
  /** Frames rendered so far while a whole animation renders. */
  renderProgress: { done: number; total: number } | null;
  /** The last render failed; cleared when another starts. */
  renderFailed: boolean;
  error: string | null;
  /** Incremented to ask the provider to render with the current settings. */
  renderRequest: number;
  /** An image is being read to load it (upload, paste or sample). */
  opening: boolean;
  /** Settings as the image loaded or was last saved with. */
  savedSettings: EditorSettings | null;
  /** The user's own image (not a sample), not saved since it loaded. */
  ownUnsaved: boolean;
  /**
   * Work a reload would lose: the user's own image, or settings that differ
   * from `savedSettings`. Derived from them by the reducer.
   */
  unsaved: boolean;
};

type SettingsUpdate =
  | Partial<EditorSettings>
  | ((settings: EditorSettings) => Partial<EditorSettings>);

/**
 * Settings to apply together with the next image loaded, sized for it (the
 * pixel art preset of a `?preset=` link). `name` is reported to analytics.
 */
export type NextLoadSettings = {
  name: string;
  settings: (
    settings: EditorSettings,
    size: { width: number; height: number },
  ) => Partial<EditorSettings>;
};

type Action =
  | {
      type: "load";
      source: SourceImage;
      next: NextLoadSettings | null;
      /** The user's own image (not a sample): unsaved work from the start. */
      own: boolean;
    }
  | { type: "opening"; opening: boolean }
  | { type: "discard" }
  | { type: "reset" }
  | { type: "update"; update: SettingsUpdate; render: boolean }
  | { type: "render" }
  | { type: "undo"; expect?: EditorSettings }
  | { type: "redo" }
  | { type: "renderStart" }
  | {
      type: "renderDone";
      result: ImageBitmap;
      index: number;
      palette: string[] | null;
      settings: EditorSettings;
    }
  | {
      type: "framesRendered";
      frames: [index: number, bitmap: ImageBitmap][];
      /** The frame shown when the render started; it becomes `result`. */
      shown: number;
      palette: string[] | null;
      progress: { done: number; total: number } | null;
      settings: EditorSettings;
    }
  | { type: "renderFailed"; error: string }
  | { type: "setError"; error: string | null }
  | { type: "saved"; saved: SavedWork };

/** What a save wrote: the image and the settings it was rendered with. */
export type SavedWork = { source: SourceImage; settings: EditorSettings };

const initialState: EditorState = {
  status: "empty",
  source: null,
  result: null,
  resultIndex: 0,
  resultFrames: null,
  resultPalette: null,
  resultSettings: null,
  frameSettings: null,
  settings: DEFAULT_SETTINGS,
  committed: DEFAULT_SETTINGS,
  history: EMPTY_HISTORY,
  isRendering: false,
  renderProgress: null,
  renderFailed: false,
  error: null,
  renderRequest: 0,
  opening: false,
  savedSettings: null,
  ownUnsaved: false,
  unsaved: false,
};

/** The user's own palette survives resets; it's saved like a document. */
function keepCustomPalette(
  next: EditorSettings,
  current: EditorSettings,
): EditorSettings {
  return { ...next, color: { ...next.color, custom: current.color.custom } };
}

/** What Reset makes of `settings`: the defaults, the custom palette kept. */
export function resetSettings(settings: EditorSettings): EditorSettings {
  return keepCustomPalette(DEFAULT_SETTINGS, settings);
}

/** The error a failed render shows (its alert offers to render again). */
export const RENDER_FAILED =
  "Rendering failed. Try a smaller image or another setting.";

const CUSTOM_PALETTE_KEY = "pixelsynth:custom-palette";

/**
 * Commits `settings`: with an image, the committed settings they replace
 * become a step to undo (none when nothing changed, so one drag that ends
 * where it started, or a retry, adds no step). Without an image, they are
 * the starting point and nothing is recorded.
 */
function commitSettings(
  state: EditorState,
  settings: EditorSettings,
): Pick<EditorState, "settings" | "committed" | "history"> {
  const changed = !sameValue(settings, state.committed);
  return {
    settings,
    committed: settings,
    history:
      state.status === "ready" && changed
        ? pushHistory(state.history, state.committed)
        : state.history,
  };
}

/** Settings back or forward one step, rendered. */
function stepHistory(
  state: EditorState,
  step: { history: History<EditorSettings>; value: EditorSettings } | null,
): EditorState {
  if (!step || state.status !== "ready") return state;
  return {
    ...state,
    settings: step.value,
    committed: step.value,
    history: step.history,
    error: null,
    renderRequest: state.renderRequest + 1,
  };
}

function reducer(state: EditorState, action: Action): EditorState {
  const next = transition(state, action);
  if (
    next === state ||
    (next.settings === state.settings &&
      next.savedSettings === state.savedSettings &&
      next.ownUnsaved === state.ownUnsaved)
  ) {
    return next;
  }
  // By value: a slider dragged back where it started changes nothing.
  const unsaved =
    next.ownUnsaved ||
    (next.savedSettings !== null &&
      !sameValue(next.settings, next.savedSettings));
  return unsaved === next.unsaved ? next : { ...next, unsaved };
}

function transition(state: EditorState, action: Action): EditorState {
  switch (action.type) {
    case "load": {
      const { width, height } = action.source.pixels;
      // Applied here, so the image's first render already uses them.
      const settings = action.next
        ? {
            ...state.settings,
            ...action.next.settings(state.settings, { width, height }),
          }
        : state.settings;
      return {
        ...initialState,
        // Settings and their history carry over to a replacing image; a
        // preset applied with it is a step to undo.
        ...commitSettings(state, settings),
        status: "ready",
        source: action.source,
        savedSettings: settings,
        ownUnsaved: action.own,
        unsaved: action.own,
        renderRequest: state.renderRequest + 1,
      };
    }
    case "opening":
      return { ...state, opening: action.opening };
    case "discard": {
      const settings = keepCustomPalette(DEFAULT_SETTINGS, state.settings);
      return {
        ...initialState,
        settings,
        committed: settings,
        renderRequest: state.renderRequest,
      };
    }
    case "reset":
      return {
        ...state,
        ...commitSettings(state, resetSettings(state.settings)),
        error: null,
        renderRequest: state.source
          ? state.renderRequest + 1
          : state.renderRequest,
      };
    case "update": {
      const partial =
        typeof action.update === "function"
          ? action.update(state.settings)
          : action.update;
      const settings = { ...state.settings, ...partial };
      // A drag step only moves `settings`; before an image, every change
      // is the new starting point.
      if (!action.render) {
        return {
          ...state,
          settings,
          committed: state.status === "ready" ? state.committed : settings,
        };
      }
      return {
        ...state,
        ...commitSettings(state, settings),
        renderRequest: state.renderRequest + 1,
      };
    }
    case "render":
      return {
        ...state,
        ...commitSettings(state, state.settings),
        renderRequest: state.renderRequest + 1,
      };
    case "undo":
      // An Undo offered for one change (a reset) does nothing once the
      // settings have moved on.
      if (action.expect && !sameValue(state.committed, action.expect)) {
        return state;
      }
      return stepHistory(state, undoHistory(state.history, state.committed));
    case "redo":
      return stepHistory(state, redoHistory(state.history, state.committed));
    case "renderStart":
      return { ...state, isRendering: true, renderFailed: false, error: null };
    case "renderDone":
      return {
        ...state,
        isRendering: false,
        result: action.result,
        resultIndex: action.index,
        resultPalette: action.palette,
        resultSettings: action.settings,
      };
    case "framesRendered": {
      const count = state.source?.animation?.frames.length ?? 0;
      const frames =
        state.resultFrames?.slice() ??
        Array<ImageBitmap | null>(count).fill(null);
      const frameSettings =
        state.frameSettings?.slice() ??
        Array<EditorSettings | null>(count).fill(null);
      let { result, resultIndex, resultSettings } = state;
      for (const [index, bitmap] of action.frames) {
        frames[index] = bitmap;
        frameSettings[index] = action.settings;
        if (index === action.shown) {
          result = bitmap;
          resultIndex = index;
          resultSettings = action.settings;
        }
      }
      return {
        ...state,
        result,
        resultIndex,
        resultFrames: frames,
        resultPalette: action.palette,
        resultSettings,
        frameSettings,
        isRendering: action.progress !== null,
        renderProgress: action.progress,
      };
    }
    case "renderFailed":
      return {
        ...state,
        isRendering: false,
        renderProgress: null,
        renderFailed: true,
        error: action.error,
      };
    case "setError":
      return { ...state, error: action.error };
    case "saved":
      // A save that finishes after the image changed saved something else;
      // edits made while it ran stay unsaved (they differ from its settings).
      if (action.saved.source !== state.source) return state;
      return {
        ...state,
        savedSettings: action.saved.settings,
        ownUnsaved: false,
      };
  }
}

type EditorActions = {
  /**
   * Reads an image file (animated GIFs decode in the render worker) and
   * loads it. Only the latest request loads: one that another upload, paste
   * or sample overtakes resolves to null. `file` can be a function that
   * fetches it, so a sample counts as requested from the click. Throws an
   * ImageLoadError with a user-facing message.
   */
  openImage: (
    file: File | (() => Promise<File>),
    origin: "own" | "sample",
  ) => Promise<SourceImage | null>;
  /** Sets (or with null, clears) settings for the next image loaded. */
  setNextLoadSettings: (next: NextLoadSettings | null) => void;
  discard: () => void;
  reset: () => void;
  /** Change settings without rendering (e.g. while a slider is dragged). */
  update: (update: SettingsUpdate) => void;
  /** Change settings and render the result. */
  commit: (update?: SettingsUpdate) => void;
  /**
   * Steps back to the settings before the last commit; with `expect`, only
   * while the committed settings are still those (an Undo offered for one
   * change).
   */
  undo: (options?: { expect?: EditorSettings }) => void;
  /** Steps forward again after an undo. */
  redo: () => void;
  setError: (error: string | null) => void;
  /**
   * A save finished: the image and settings it wrote are safe. Settings
   * changed since still count as unsaved.
   */
  markSaved: (saved: SavedWork) => void;
  /** Encodes rendered animation frames as a GIF in the render worker. */
  encodeGif: (
    frames: Pixels[],
    factor: number,
    onProgress?: (done: number, total: number) => void,
  ) => Promise<Uint8Array<ArrayBuffer>>;
};

/**
 * The processed image for a frame: the still result or an animation's
 * frame. Null when that frame has no render (yet).
 */
export function frameResult(
  { source, result, resultFrames }: EditorState,
  frame: number,
): ImageBitmap | null {
  if (!source?.animation) return result;
  return resultFrames?.[frame] ?? null;
}

/**
 * Whether the processed image for a frame shows the current settings, not
 * an earlier render left on screen while a newer one runs (or failed).
 * Compared by value: settings changed and changed back (a slider dragged
 * back where it started, which commits nothing) still match the render.
 */
export function isFrameCurrent(
  { source, settings, resultSettings, frameSettings }: EditorState,
  frame: number,
): boolean {
  const rendered = source?.animation ? frameSettings?.[frame] : resultSettings;
  return !!rendered && sameValue(rendered, settings);
}

/** Every frame of an animation, once all of them show the current settings. */
export function currentFrames({
  resultFrames,
  frameSettings,
  settings,
}: EditorState): ImageBitmap[] | null {
  if (
    !resultFrames ||
    !frameSettings?.every((s) => !!s && sameValue(s, settings))
  ) {
    return null;
  }
  return resultFrames as ImageBitmap[];
}

function closeImage({ bitmap, animation }: SourceImage) {
  bitmap.close();
  animation?.bitmaps.forEach((frame) => frame.close());
}

const EditorStateContext = createContext<EditorState | undefined>(undefined);
const EditorActionsContext = createContext<EditorActions | undefined>(
  undefined,
);

export function EditorProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const latestRender = useRef(0);
  const latestOpen = useRef(0);
  const renderer = useRef<RenderClient | null>(null);
  const nextLoad = useRef<NextLoadSettings | null>(null);
  const { frame, setFrame, setPlaying, resetView } = useCanvasContext();
  const toast = useToast();
  // The image a replacement took the place of, kept open while a toast
  // offers it back: undo covers settings, and a pasted image may have been
  // the only copy.
  const replaced = useRef<{
    image: SourceImage;
    own: boolean;
    by: SourceImage;
    dismiss: () => void;
  } | null>(null);
  // Read when a render starts, without re-running the render effect.
  const shownFrame = useRef(frame);
  useEffect(() => {
    shownFrame.current = frame;
  }, [frame]);

  // Started on first use: the studio's content pages share this provider and
  // never need the worker.
  const getRenderer = useCallback(
    () => (renderer.current ??= new RenderClient()),
    [],
  );
  useEffect(
    () => () => {
      // An image still being read must not start a new worker after this.
      latestOpen.current += 1;
      renderer.current?.dispose();
      renderer.current = null;
      const held = replaced.current;
      replaced.current = null;
      if (held) closeImage(held.image);
    },
    [],
  );

  const actions = useMemo<EditorActions>(() => {
    // Invalidate in-flight renders so they cannot publish over a new state.
    const cancelRenders = () => {
      latestRender.current += 1;
    };

    /** Lets go of a replaced image, unless it is on screen again. */
    const release = () => {
      const held = replaced.current;
      if (!held) return;
      replaced.current = null;
      held.dismiss();
      if (held.image !== sourceRef.current) closeImage(held.image);
    };

    const load = (source: SourceImage, own: boolean, offerUndo = true) => {
      const previous = sourceRef.current;
      const previousOwn = ownUnsavedRef.current;
      release();
      cancelRenders();
      shownFrame.current = 0;
      setFrame(0);
      // A new image starts fitted to the view.
      resetView();
      // Playback starts paused for people who prefer reduced motion.
      setPlaying(!!source.animation && !prefersReducedMotion());
      const next = nextLoad.current;
      nextLoad.current = null;
      dispatch({ type: "load", source, next, own });
      if (next) track("preset_applied", { preset: next.name });
      if (!previous || !offerUndo) return;

      const held = { image: previous, own: previousOwn, by: source };
      replaced.current = {
        ...held,
        dismiss: toast({
          message: "Image replaced. The settings stay.",
          action: {
            label: "Undo",
            onClick: () => {
              if (replaced.current?.image !== held.image) return;
              if (sourceRef.current !== held.by) return;
              replaced.current = null;
              load(held.image, held.own, false);
            },
          },
          onClose: () => {
            if (replaced.current?.image === held.image) release();
          },
        }),
      };
    };

    return {
      openImage: (file, origin) =>
        openLatest(latestOpen, file, {
          read: (resolved) => loadImageFile(resolved, getRenderer()),
          close: closeImage,
          load: (image) => load(image, origin === "own"),
          setOpening: (opening) => dispatch({ type: "opening", opening }),
        }),
      setNextLoadSettings: (next) => {
        nextLoad.current = next;
      },
      discard: () => {
        release();
        cancelRenders();
        // An image still being read must not appear after this.
        latestOpen.current += 1;
        setPlaying(false);
        dispatch({ type: "discard" });
      },
      reset: () => {
        cancelRenders();
        dispatch({ type: "reset" });
      },
      update: (update) => dispatch({ type: "update", update, render: false }),
      commit: (update) =>
        update
          ? dispatch({ type: "update", update, render: true })
          : dispatch({ type: "render" }),
      // A step requests its own render, which supersedes any running one;
      // with nothing to step, a running render must still finish.
      undo: (options) => dispatch({ type: "undo", expect: options?.expect }),
      redo: () => dispatch({ type: "redo" }),
      setError: (error) => dispatch({ type: "setError", error }),
      markSaved: (saved) => dispatch({ type: "saved", saved }),
      encodeGif: (frames, factor, onProgress) => {
        const animation = sourceRef.current?.animation;
        if (!animation) return Promise.reject(new Error("No animation"));
        return getRenderer().encodeGif(
          frames,
          animation.delays,
          animation.loop,
          factor,
          onProgress,
        );
      },
    };
  }, [getRenderer, setFrame, setPlaying, resetView, toast]);

  const { renderRequest, source, status, settings, result, resultFrames } =
    state;
  const sourceRef = useRef(source);
  useEffect(() => {
    sourceRef.current = source;
  }, [source]);
  const ownUnsavedRef = useRef(state.ownUnsaved);
  useEffect(() => {
    ownUnsavedRef.current = state.ownUnsaved;
  }, [state.ownUnsaved]);

  // Restore and persist the custom palette (per browser, best effort).
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(CUSTOM_PALETTE_KEY) ?? "null",
      );
      if (
        Array.isArray(saved) &&
        saved.length >= 2 &&
        saved.every((c) => typeof c === "string" && HEX_COLOR.test(c))
      ) {
        dispatch({
          type: "update",
          update: (s) => ({ color: { ...s.color, custom: saved } }),
          render: false,
        });
      }
    } catch {
      // Storage unavailable: keep the default custom palette.
    }
  }, []);
  const customPalette = settings.color.custom;
  useEffect(() => {
    // The untouched default is never written: on mount this effect runs
    // before the restored palette lands, and would overwrite it.
    if (customPalette === DEFAULT_SETTINGS.color.custom) return;
    try {
      localStorage.setItem(CUSTOM_PALETTE_KEY, JSON.stringify(customPalette));
    } catch {
      // Storage unavailable or full: the palette just won't persist.
    }
  }, [customPalette]);

  // The worker keeps its own copy of the source pixels (every frame), until
  // the image is discarded.
  useEffect(() => {
    if (!source) {
      renderer.current?.clear();
      return;
    }
    getRenderer().setSource(source.animation?.frames ?? [source.pixels]);
    return () => {
      // A replaced image stays open while it can come back.
      if (replaced.current?.image !== source) closeImage(source);
    };
  }, [source, getRenderer]);

  // Free rendered bitmaps' GPU memory once no state refers to them (an
  // animation's `result` is also one of its `resultFrames`).
  const liveBitmaps = useRef(new Set<ImageBitmap>());
  useEffect(() => {
    const live = new Set<ImageBitmap>();
    if (result) live.add(result);
    resultFrames?.forEach((bitmap) => bitmap && live.add(bitmap));
    liveBitmaps.current.forEach((bitmap) => {
      if (!live.has(bitmap)) bitmap.close();
    });
    liveBitmaps.current = live;
  }, [result, resultFrames]);

  // Renders run after the state update that requested them, so they always
  // see the latest settings. Only the most recent render may publish a result.
  useEffect(() => {
    if (renderRequest === 0 || !source || status === "empty") return;

    const id = ++latestRender.current;
    const client = getRenderer();
    const animation = source.animation;
    const shown = animation ? shownFrame.current : 0;
    const isLatest = () => id === latestRender.current;
    const failed = (error: unknown) => {
      if (error instanceof RenderCancelledError) return;
      console.error(error);
      if (isLatest()) {
        dispatch({
          type: "renderFailed",
          error: RENDER_FAILED,
        });
      }
    };
    dispatch({ type: "renderStart" });

    if (!animation) {
      client
        .render(settings)
        .then(async ({ pixels, palette }) => ({
          bitmap: await toBitmap(pixels),
          palette,
        }))
        .then(({ bitmap, palette }) => {
          if (isLatest()) {
            dispatch({
              type: "renderDone",
              result: bitmap,
              index: shown,
              palette,
              settings,
            });
          } else {
            bitmap.close();
          }
        })
        .catch(failed);
      return;
    }

    // The whole animation, shown frame first so it updates at once. Frames
    // are published in batches to keep React renders few.
    const order = [shown];
    for (let i = 0; i < animation.frames.length; i++) {
      if (i !== shown) order.push(i);
    }
    let batch: [number, ImageBitmap][] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    let palette: string[] | null = null;
    let progress = { done: 0, total: order.length };
    let conversions = Promise.resolve();
    const publish = (complete: boolean) => {
      clearTimeout(timer);
      timer = undefined;
      const frames = batch;
      batch = [];
      if (!isLatest()) return frames.forEach(([, bitmap]) => bitmap.close());
      dispatch({
        type: "framesRendered",
        frames,
        shown,
        palette,
        progress: complete ? null : progress,
        settings,
      });
    };

    client
      .renderFrames(settings, order, (index, result, done, total) => {
        palette = result.palette;
        // Chained so frames publish in the order they were rendered.
        conversions = conversions.then(async () => {
          batch.push([index, await toBitmap(result.pixels)]);
          progress = { done, total };
          if (done === 1) publish(false);
          else timer ??= setTimeout(() => publish(false), FRAME_BATCH_MS);
        });
      })
      .then(() => conversions)
      .then(() => publish(true))
      .catch((error: unknown) => {
        void conversions.then(() => {
          clearTimeout(timer);
          batch.forEach(([, bitmap]) => bitmap.close());
          batch = [];
        });
        failed(error);
      });
    // Only an explicit render request triggers a render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderRequest]);

  return (
    <EditorActionsContext.Provider value={actions}>
      <EditorStateContext.Provider value={state}>
        {children}
      </EditorStateContext.Provider>
    </EditorActionsContext.Provider>
  );
}

/** The state transitions alone, for tests. */
export { initialState as initialEditorState, reducer as editorReducer };

/** How often frames of an animation render are published, in ms. */
const FRAME_BATCH_MS = 150;

function toBitmap({ data, width, height }: Pixels) {
  return createImageBitmap(new ImageData(data, width, height));
}

export function useEditorState() {
  const context = useContext(EditorStateContext);
  if (!context) {
    throw new Error("useEditorState must be used within an EditorProvider");
  }
  return context;
}

export function useEditorActions() {
  const context = useContext(EditorActionsContext);
  if (!context) {
    throw new Error("useEditorActions must be used within an EditorProvider");
  }
  return context;
}
