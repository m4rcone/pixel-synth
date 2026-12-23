"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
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
  editorReducer,
  initialEditorState,
  loadedSettings,
  updatedSettings,
  type EditorState,
  type NextLoadSettings,
  type SavedWork,
  type SettingsUpdate,
  type Step,
} from "@/contexts/editor-reducer";
import { useStudioTexts } from "@/i18n/texts";
import { canvasSize } from "@/lib/canvas-size";
import type { Crop } from "@/lib/editor/crop";
import { sameValue } from "@/lib/editor/history";
import {
  loadImageFile,
  openedImage,
  partOf,
  sameImage,
  type SourceImage,
} from "@/lib/editor/load-image";
import { openingScale } from "@/lib/editor/opening";
import { HEX_COLOR } from "@/lib/editor/pixels";
import type { PrintSize } from "@/lib/editor/print";
import { RenderCancelledError, RenderClient } from "@/lib/editor/render-client";
import type { PlatesOptions } from "@/lib/editor/export-plates";
import type { SvgOptions } from "@/lib/editor/export-svg";
import { DEFAULT_SETTINGS, type EditorSettings } from "@/lib/editor/settings";
import { track } from "@/lib/track";

export {
  currentFrames,
  frameResult,
  isFrameCurrent,
  resetSettings,
  shownResult,
  type EditorStatus,
  type NextLoadSettings,
  type SavedWork,
} from "@/contexts/editor-reducer";

const CUSTOM_PALETTE_KEY = "pixelsynth:custom-palette";

type EditorActions = {
  /**
   * Reads an image file (animated GIFs decode in the render worker) and
   * loads it. Only the latest request loads: one that another upload, paste
   * or sample overtakes resolves to null. `file` can be a function that
   * fetches it, so a sample counts as requested from the click. `recipe`:
   * settings the image comes with (a gallery work's), unless a preset is
   * waiting for the next image; `whole`: it opens at its own size, not at
   * one made for the screen. Throws an ImageLoadError, which says
   * why, for an image that can't be opened.
   */
  openImage: (
    file: File | (() => Promise<File>),
    origin: "own" | "sample",
    options?: { recipe?: NextLoadSettings; whole?: boolean },
  ) => Promise<SourceImage | null>;
  /** Sets (or with null, clears) settings for the next image loaded. */
  setNextLoadSettings: (next: NextLoadSettings | null) => void;
  /**
   * Leaves a part of an image, turned, or with null all of it, as it was
   * opened: a step to undo. Of the one on screen: if another took its place
   * meanwhile, nothing.
   */
  crop: (image: SourceImage, crop: Crop | null) => void;
  discard: () => void;
  reset: () => void;
  /** Change settings without rendering (e.g. while a slider is dragged). */
  update: (update: SettingsUpdate) => void;
  /** Change settings and render the result. */
  commit: (update?: SettingsUpdate) => void;
  /**
   * Shows a still image with a change to the settings, without making it (an
   * option, while its list is open); null shows it as it is again.
   */
  tryOut: (update: SettingsUpdate | null) => void;
  /**
   * Makes one step to undo of all those since `from`, the committed settings
   * of that moment: a gesture that committed on its way (the first click of
   * a double-click) undoes as a whole.
   */
  joinSteps: (from: EditorSettings) => void;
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
  /** Sets the size the image prints at, or with null, none. */
  setPrint: (print: PrintSize | null) => void;
  /**
   * A frame rendered with `settings` as a PNG, enlarged `factor` times,
   * made in the render worker from the rendered pixels; with
   * `pixelsPerMeter`, it carries that density. Throws an
   * ExportUnsupportedError where the browser can't encode it there.
   */
  exportPng: (
    settings: EditorSettings,
    frame: number,
    factor: number,
    pixelsPerMeter?: number,
  ) => Promise<Blob>;
  /**
   * A frame rendered with `settings` as a ZIP: a file per ink and the image
   * they print, as PNGs enlarged `factor` times or as SVGs. Throws an
   * ExportUnsupportedError where the browser can't encode the PNGs.
   */
  exportPlates: (
    settings: EditorSettings,
    frame: number,
    factor: number,
    options: PlatesOptions,
  ) => Promise<Blob>;
  /**
   * The ids of the inks a frame's plates export has a file for: a palette's
   * colors that nothing uses get none.
   */
  plateInks: (
    settings: EditorSettings,
    frame: number,
    paperless: boolean,
  ) => Promise<string[]>;
  /**
   * A frame rendered with `settings` as an SVG, a layer per ink: a screen's
   * dots as smooth outlines, any other look as the outline of its pixels.
   */
  exportSvg: (
    settings: EditorSettings,
    frame: number,
    options: SvgOptions,
  ) => Promise<Blob>;
  /**
   * A frame of an ASCII render with `settings` as plain text: a character
   * per cell, a line per row.
   */
  exportText: (settings: EditorSettings, frame: number) => Promise<Blob>;
  /**
   * The animation rendered with `settings` as a GIF, enlarged `factor`
   * times, made in the render worker. Throws a TooManyColorsError past 256
   * colors.
   */
  exportGif: (
    settings: EditorSettings,
    factor: number,
    onProgress?: (done: number, total: number) => void,
  ) => Promise<Uint8Array<ArrayBuffer>>;
};

function closeImage(image: SourceImage) {
  const { bitmap, animation } = openedImage(image);
  bitmap.close();
  animation?.bitmaps.forEach((frame) => frame.close());
}

/** The frames the render worker gets for an image, whatever part it is. */
const framesOf = (image: SourceImage) =>
  image.animation?.frames ?? [openedImage(image).pixels];

/** An image that opens at a size that suits it and the canvas. */
function withOpening(image: SourceImage) {
  const { pixels, whole } = image;
  pixels.opening = whole
    ? 1
    : openingScale(pixels, canvasSize(!!image.animation));
  return image;
}

const EditorStateContext = createContext<EditorState | undefined>(undefined);
const EditorActionsContext = createContext<EditorActions | undefined>(
  undefined,
);

export function EditorProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(editorReducer, initialEditorState);
  const latestRender = useRef(0);
  const latestPreview = useRef(0);
  const latestOpen = useRef(0);
  const renderer = useRef<RenderClient | null>(null);
  const nextLoad = useRef<NextLoadSettings | null>(null);
  const { frame, setFrame, setPlaying, resetView } = useCanvasContext();
  const toast = useToast();
  const t = useStudioTexts();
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
  /** Closes an image for good, here and in the render worker. */
  const closeSource = useCallback((image: SourceImage) => {
    closeImage(image);
    renderer.current?.dropSource(framesOf(image));
  }, []);
  // Torn down a moment after unmounting: in development React unmounts and
  // mounts again at once, which must not cancel an image already being read
  // (an upload or a link's, from just before) or end the worker reading it.
  const teardown = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    clearTimeout(teardown.current);
    return () => {
      teardown.current = setTimeout(() => {
        // An image still being read must not start a new worker after this.
        latestOpen.current += 1;
        renderer.current?.dispose();
        renderer.current = null;
        const held = replaced.current;
        replaced.current = null;
        if (held) closeImage(held.image);
      });
    };
  }, []);

  const actions = useMemo<EditorActions>(() => {
    // Invalidate in-flight renders and previews so they cannot publish over
    // a new state.
    const cancelRenders = () => {
      latestRender.current += 1;
      latestPreview.current += 1;
    };

    /** Lets go of a replaced image, unless it is on screen again. */
    const release = () => {
      const held = replaced.current;
      if (!held) return;
      replaced.current = null;
      held.dismiss();
      if (!sameImage(held.image, sourceRef.current)) closeSource(held.image);
    };

    /** Before a step to another part of the image: its renders are not. */
    const leaveFor = (step: Step | undefined) => {
      if (!step || step.source === stateRef.current.source) return;
      cancelRenders();
      resetView();
    };

    /**
     * Shows an image, in place of the one on screen, which can come back:
     * then `saved` is what was last saved of it, and there is no way back
     * from that.
     */
    const load = (
      source: SourceImage,
      {
        own,
        recipe,
        saved,
      }: { own: boolean; recipe?: NextLoadSettings; saved?: SavedWork },
    ) => {
      const previous = sourceRef.current;
      release();
      cancelRenders();
      shownFrame.current = 0;
      setFrame(0);
      // A new image starts fitted to the view.
      resetView();
      // Playback starts paused for people who prefer reduced motion.
      setPlaying(!!source.animation && !prefersReducedMotion());
      // A preset waiting for the next image (a `?preset=` link) is what the
      // visitor came to try: it wins over a work's recipe.
      const waiting = nextLoad.current;
      nextLoad.current = null;
      const next = waiting ?? recipe ?? null;
      // The settings it brings, as the reducer applies them: a step to undo
      // when they change the committed ones.
      const current = stateRef.current;
      const settings = loadedSettings(current.settings, source, next);
      const brought =
        next &&
        current.status === "ready" &&
        !sameValue(settings, current.committed)
          ? settings
          : null;
      dispatch({ type: "load", source, next, own, saved });
      if (waiting) track("preset_applied", { preset: waiting.name });
      if (!previous || saved) return;

      const held = {
        image: previous,
        by: source,
        own: current.ownUnsaved,
        saved: {
          source: current.savedSource ?? previous,
          settings: current.savedSettings ?? current.settings,
        },
      };
      replaced.current = {
        ...held,
        dismiss: toast({
          message: brought ? t.imageAndSettingsReplaced : t.imageReplaced,
          action: {
            label: t.undo,
            onClick: () => {
              if (replaced.current?.image !== held.image) return;
              if (!sameImage(sourceRef.current, held.by)) return;
              replaced.current = null;
              // The settings before it too, unless they changed since.
              if (brought) {
                latestPreview.current += 1;
                dispatch({ type: "undo", expect: brought });
              }
              load(held.image, held);
            },
          },
          onClose: () => {
            if (replaced.current?.image === held.image) release();
          },
        }),
      };
    };

    return {
      openImage: (file, origin, { recipe, whole } = {}) =>
        openLatest(latestOpen, file, {
          read: async (resolved) => {
            const image = await loadImageFile(resolved, getRenderer());
            image.whole = whole;
            return withOpening(image);
          },
          close: closeSource,
          load: (image) => load(image, { own: origin === "own", recipe }),
          setOpening: (opening) => dispatch({ type: "opening", opening }),
        }),
      setNextLoadSettings: (next) => {
        nextLoad.current = next;
      },
      crop: (image, crop) => {
        const source = sourceRef.current;
        if (!source || !sameImage(image, source)) return;
        if (sameValue(crop, source.part?.crop ?? null)) return;
        cancelRenders();
        resetView();
        dispatch({ type: "crop", source: withOpening(partOf(source, crop)) });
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
      tryOut: (update) => {
        // One still being made must not show off the options, nor once the
        // list is closed.
        const { settings } = stateRef.current;
        if (!update || sameValue(updatedSettings(settings, update), settings)) {
          latestPreview.current += 1;
        }
        dispatch({ type: "try", update });
      },
      joinSteps: (from) => dispatch({ type: "joinSteps", from }),
      // A step requests its own render, which supersedes any running one;
      // with nothing to step, a running render must still finish. A preview
      // of the settings stepped away from must not show.
      undo: (options) => {
        const { committed, history } = stateRef.current;
        const expect = options?.expect;
        if (expect && !sameValue(committed, expect)) return;
        latestPreview.current += 1;
        leaveFor(history.past.at(-1));
        dispatch({ type: "undo", expect });
      },
      redo: () => {
        latestPreview.current += 1;
        leaveFor(stateRef.current.history.future[0]);
        dispatch({ type: "redo" });
      },
      setError: (error) => dispatch({ type: "setError", error }),
      markSaved: (saved) => dispatch({ type: "saved", saved }),
      setPrint: (print) => dispatch({ type: "print", print }),
      exportPng: (settings, frame, factor, pixelsPerMeter) =>
        getRenderer().exportPng(settings, frame, factor, pixelsPerMeter),
      exportPlates: (settings, frame, factor, options) =>
        getRenderer().exportPlates(settings, frame, factor, options),
      plateInks: (settings, frame, paperless) =>
        getRenderer().plateInks(settings, frame, paperless),
      exportSvg: (settings, frame, options) =>
        getRenderer().exportSvg(settings, frame, options),
      exportText: (settings, frame) =>
        getRenderer().exportText(settings, frame),
      exportGif: (settings, factor, onProgress) => {
        const animation = sourceRef.current?.animation;
        if (!animation) return Promise.reject(new Error("No animation"));
        return getRenderer().exportGif(settings, animation, factor, onProgress);
      },
    };
  }, [getRenderer, closeSource, setFrame, setPlaying, resetView, toast, t]);

  const {
    renderRequest,
    previewRequest,
    source,
    status,
    settings,
    result,
    resultFrames,
    preview,
  } = state;
  // The state as of the last commit, for work that starts later (a preview
  // on the next animation frame).
  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  });
  const sourceRef = useRef(source);
  useEffect(() => {
    sourceRef.current = source;
  }, [source]);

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

  // The source pixels (every frame) move to the render worker, which keeps
  // them until the image is closed: discarded, or replaced past Undo.
  useEffect(() => {
    if (!source) {
      renderer.current?.clear();
      return;
    }
    const { bitmap, animation, pixels, part } = source;
    getRenderer().setSource(
      framesOf(source),
      animation?.bitmaps ?? [bitmap],
      part && { crop: part.crop, size: pixels },
    );
  }, [source, getRenderer]);
  const opened = source && openedImage(source);
  useEffect(() => {
    if (!opened) return;
    return () => {
      // A replaced image stays open while it can come back.
      if (!sameImage(replaced.current?.image ?? null, opened)) {
        closeSource(opened);
      }
    };
  }, [opened, closeSource]);

  // Free rendered bitmaps' GPU memory once no state refers to them (an
  // animation's `result` is also one of its `resultFrames`).
  const liveBitmaps = useRef(new Set<ImageBitmap>());
  useEffect(() => {
    const live = new Set<ImageBitmap>();
    if (result) live.add(result);
    if (preview) live.add(preview);
    resultFrames?.forEach((bitmap) => bitmap && live.add(bitmap));
    liveBitmaps.current.forEach((bitmap) => {
      if (!live.has(bitmap)) bitmap.close();
    });
    liveBitmaps.current = live;
  }, [result, resultFrames, preview]);

  // While a control is dragged over a still image, or an option tried on
  // it, previews of the settings at full size, the very pixels a render
  // gives (a smaller stand-in, enlarged, looked like another effect): one at
  // a time, at most one per animation frame, always of the latest settings.
  const previewing = useRef(false);
  const previewAgain = useRef(false);
  const requestPreview = useCallback(() => {
    previewAgain.current = true;
    if (previewing.current) return;
    previewing.current = true;
    // Runs while a newer preview is wanted.
    const next = () => {
      if (!previewAgain.current) {
        previewing.current = false;
        return;
      }
      previewAgain.current = false;
      requestAnimationFrame(() => {
        const { source, status, committed, trying, settings } =
          stateRef.current;
        const shown = trying ?? settings;
        // Back where it started: the result shows these settings.
        if (
          !source ||
          source.animation ||
          status !== "ready" ||
          sameValue(shown, committed)
        ) {
          return next();
        }
        const id = latestPreview.current;
        getRenderer()
          .preview(shown)
          .then(({ bitmap }) => {
            if (id === latestPreview.current) {
              dispatch({
                type: "previewDone",
                preview: bitmap,
                settings: shown,
              });
            } else {
              bitmap.close();
            }
          })
          .catch((error: unknown) => {
            // A preview only stands in for a moment; renders report errors.
            if (!(error instanceof RenderCancelledError)) console.warn(error);
          })
          .finally(next);
      });
    };
    next();
  }, [getRenderer]);
  useEffect(() => {
    if (previewRequest) requestPreview();
  }, [previewRequest, requestPreview]);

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
        latestPreview.current += 1;
        dispatch({
          type: "renderFailed",
          error: t.renderFailed,
        });
      }
    };
    dispatch({ type: "renderStart" });

    if (!animation) {
      client
        .render(settings)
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
      .renderFrames(settings, order, (index, frame, done, total) => {
        // Frames arrive in the order they were rendered.
        palette = frame.palette;
        batch.push([index, frame.bitmap]);
        progress = { done, total };
        if (done === 1) publish(false);
        else timer ??= setTimeout(() => publish(false), FRAME_BATCH_MS);
      })
      .then(() => publish(true))
      .catch((error: unknown) => {
        clearTimeout(timer);
        batch.forEach(([, bitmap]) => bitmap.close());
        batch = [];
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

/** How often frames of an animation render are published, in ms. */
const FRAME_BATCH_MS = 150;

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
