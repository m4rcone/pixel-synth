import {
  EMPTY_HISTORY,
  pushHistory,
  redoHistory,
  sameValue,
  undoHistory,
  type History,
} from "@/lib/editor/history";
import type { SourceImage } from "@/lib/editor/load-image";
import type { PrintSize } from "@/lib/editor/print";
import {
  DEFAULT_SETTINGS,
  type EditorSettings,
  type ImageSize,
} from "@/lib/editor/settings";

// The editor's state and its transitions, as pure functions: the provider
// (editor-context.tsx) runs them, and tests drive them directly.

/**
 * - `empty`: no image loaded.
 * - `ready`: image loaded and rendered on arrival; every committed setting
 *   change re-renders.
 */
export type EditorStatus = "empty" | "ready";

export type EditorState = {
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
  /** Commits to undo and redo, for the image loaded. */
  history: History<Step>;
  /**
   * The size the image prints at, or null for none: exports carry it. Kept
   * from one image to the next, outside the settings (a look or a settings
   * link doesn't set a paper size) and their undo history.
   */
  print: PrintSize | null;
  isRendering: boolean;
  /** Frames rendered so far while a whole animation renders. */
  renderProgress: { done: number; total: number } | null;
  /** The last render failed; cleared when another starts. */
  renderFailed: boolean;
  error: string | null;
  /** Incremented to ask the provider to render with the current settings. */
  renderRequest: number;
  /**
   * A render of the settings being dragged (still images only), at full
   * size, shown in place of `result` until a render of the current
   * settings arrives (see {@link shownResult}).
   */
  preview: ImageBitmap | null;
  /** Settings `preview` was rendered with. */
  previewSettings: EditorSettings | null;
  /** Incremented, while a control is dragged, to ask for a new preview. */
  previewRequest: number;
  /**
   * The settings with the option a list is on, while it is open: the image
   * shows them (still images only), and nothing else knows of them until
   * the option is chosen.
   */
  trying: EditorSettings | null;
  /** An image is being read to load it (upload, paste or sample). */
  opening: boolean;
  /** Settings as the image loaded or was last saved with, and its part. */
  savedSettings: EditorSettings | null;
  savedSource: SourceImage | null;
  /** The user's own image (not a sample), not saved since it loaded. */
  ownUnsaved: boolean;
  /**
   * Work a reload would lose: the user's own image, or a crop or settings
   * that differ from those saved. Derived from them by the reducer.
   */
  unsaved: boolean;
};

/** What undo steps back to: settings, and the part of the image under them. */
export type Step = { settings: EditorSettings; source: SourceImage | null };

export type SettingsUpdate =
  | Partial<EditorSettings>
  | ((settings: EditorSettings) => Partial<EditorSettings>);

/**
 * Settings to apply together with an image, sized for it: the pixel art
 * preset of a `?preset=` link, waiting for the next image (its `name` is
 * reported to analytics), or a gallery work's recipe, which comes with its
 * own.
 */
export type NextLoadSettings = {
  name: string;
  settings: (
    settings: EditorSettings,
    size: ImageSize,
  ) => Partial<EditorSettings>;
};

export type EditorAction =
  | {
      type: "load";
      source: SourceImage;
      next: NextLoadSettings | null;
      /** The user's own image (not a sample): unsaved work from the start. */
      own: boolean;
      /** What was last saved of an image that comes back, or it opened as. */
      saved?: SavedWork;
    }
  | { type: "opening"; opening: boolean }
  /** Another part of the image, or all of it again (see `partOf`). */
  | { type: "crop"; source: SourceImage }
  | { type: "discard" }
  | { type: "reset" }
  | { type: "update"; update: SettingsUpdate; render: boolean }
  | { type: "try"; update: SettingsUpdate | null }
  | { type: "render" }
  | { type: "joinSteps"; from: EditorSettings }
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
  | { type: "previewDone"; preview: ImageBitmap; settings: EditorSettings }
  | { type: "setError"; error: string | null }
  | { type: "print"; print: PrintSize | null }
  | { type: "saved"; saved: SavedWork };

/** What a save wrote: the image and the settings it was rendered with. */
export type SavedWork = { source: SourceImage; settings: EditorSettings };

export const initialEditorState: EditorState = {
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
  print: null,
  isRendering: false,
  renderProgress: null,
  renderFailed: false,
  error: null,
  renderRequest: 0,
  preview: null,
  previewSettings: null,
  previewRequest: 0,
  trying: null,
  opening: false,
  savedSettings: null,
  savedSource: null,
  ownUnsaved: false,
  unsaved: false,
};

const NO_PREVIEW = { preview: null, previewSettings: null } as const;

/** Nothing rendered yet, of an image or of another part of it. */
const NO_RESULT = {
  result: null,
  resultIndex: 0,
  resultFrames: null,
  resultPalette: null,
  resultSettings: null,
  frameSettings: null,
  isRendering: false,
  renderProgress: null,
  ...NO_PREVIEW,
} as const;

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

/** The settings an image opens with: the current ones, and what it brings. */
export function loadedSettings(
  settings: EditorSettings,
  source: SourceImage,
  next: NextLoadSettings | null,
): EditorSettings {
  return next
    ? { ...settings, ...next.settings(settings, source.pixels) }
    : settings;
}

/** `settings` with an update's changes. */
export function updatedSettings(
  settings: EditorSettings,
  update: SettingsUpdate,
) {
  const changes = typeof update === "function" ? update(settings) : update;
  return { ...settings, ...changes };
}

/** The error a failed render shows (its alert offers to render again). */
export const RENDER_FAILED =
  "Rendering failed. Try a smaller image or another setting.";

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
        ? pushHistory(state.history, presentStep(state))
        : state.history,
  };
}

/** Where the editor is: what the next change steps away from. */
const presentStep = ({ committed, source }: EditorState): Step => ({
  settings: committed,
  source,
});

/**
 * A history that moves on to another image, from `settings`: its steps
 * between settings, on that image. A crop was a step on the image before.
 */
function moveHistory(
  { past, future }: History<Step>,
  settings: EditorSettings,
  source: SourceImage,
): History<Step> {
  /** Steps that lead somewhere, given what each one is next to. */
  const kept = (
    steps: readonly Step[],
    next: (i: number) => Step | undefined,
  ) =>
    steps
      .filter(
        (step, i) => !sameValue(step.settings, next(i)?.settings ?? settings),
      )
      .map((step) => ({ ...step, source }));
  return {
    past: kept(past, (i) => past[i + 1]),
    future: kept(future, (i) => future[i - 1]),
  };
}

/** Back or forward one step, rendered. */
function stepHistory(
  state: EditorState,
  step: { history: History<Step>; value: Step } | null,
): EditorState {
  if (!step || state.status !== "ready") return state;
  const { settings, source } = step.value;
  return {
    ...state,
    ...(source === state.source ? NO_PREVIEW : NO_RESULT),
    source,
    settings,
    committed: settings,
    history: step.history,
    error: null,
    renderRequest: state.renderRequest + 1,
  };
}

export function editorReducer(
  state: EditorState,
  action: EditorAction,
): EditorState {
  let next = transition(state, action);
  // An option tried was one of the settings before.
  if (next.trying && next.settings !== state.settings) {
    next = { ...next, trying: null };
  }
  if (
    next === state ||
    (next.settings === state.settings &&
      next.source === state.source &&
      next.savedSettings === state.savedSettings &&
      next.savedSource === state.savedSource &&
      next.ownUnsaved === state.ownUnsaved)
  ) {
    return next;
  }
  // By value: a slider dragged back where it started changes nothing.
  const unsaved =
    next.ownUnsaved ||
    (next.savedSettings !== null &&
      (next.source !== next.savedSource ||
        !sameValue(next.settings, next.savedSettings)));
  return unsaved === next.unsaved ? next : { ...next, unsaved };
}

function transition(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case "load": {
      // Applied here, so the image's first render already uses them.
      const settings = loadedSettings(
        state.settings,
        action.source,
        action.next,
      );
      // Settings and their history carry over to a replacing image; a
      // preset applied with it is a step to undo.
      const { history, ...committed } = commitSettings(state, settings);
      return {
        ...initialEditorState,
        ...committed,
        history: moveHistory(history, settings, action.source),
        status: "ready",
        source: action.source,
        print: state.print,
        savedSettings: action.saved?.settings ?? settings,
        savedSource: action.saved?.source ?? action.source,
        ownUnsaved: action.own,
        unsaved: action.own,
        renderRequest: state.renderRequest + 1,
        previewRequest: state.previewRequest,
      };
    }
    case "opening":
      return { ...state, opening: action.opening };
    case "crop":
      if (state.status !== "ready" || action.source === state.source) {
        return state;
      }
      return {
        ...state,
        ...NO_RESULT,
        source: action.source,
        history: pushHistory(state.history, presentStep(state)),
        trying: null,
        error: null,
        renderRequest: state.renderRequest + 1,
      };
    case "discard": {
      const settings = keepCustomPalette(DEFAULT_SETTINGS, state.settings);
      return {
        ...initialEditorState,
        settings,
        committed: settings,
        print: state.print,
        renderRequest: state.renderRequest,
        previewRequest: state.previewRequest,
      };
    }
    case "reset":
      return {
        ...state,
        ...commitSettings(state, resetSettings(state.settings)),
        error: null,
        ...NO_PREVIEW,
        renderRequest: state.source
          ? state.renderRequest + 1
          : state.renderRequest,
      };
    case "update": {
      const settings = updatedSettings(state.settings, action.update);
      // A drag step only moves `settings` (and asks for a preview of a
      // still image); before an image, every change is the new starting
      // point.
      if (!action.render) {
        const ready = state.status === "ready";
        return {
          ...state,
          settings,
          committed: ready ? state.committed : settings,
          previewRequest:
            ready && !state.source?.animation
              ? state.previewRequest + 1
              : state.previewRequest,
        };
      }
      return {
        ...state,
        ...commitSettings(state, settings),
        renderRequest: state.renderRequest + 1,
      };
    }
    case "try": {
      if (!action.update) {
        // Chosen, it is the settings by now: its preview stays for them.
        return state.trying ? { ...state, trying: null, ...NO_PREVIEW } : state;
      }
      if (state.status !== "ready" || state.source?.animation) return state;
      const trying = updatedSettings(state.settings, action.update);
      return {
        ...state,
        trying,
        // Off the options, the image is as it was: the last one tried must
        // not show again before the next one's preview.
        ...(sameValue(trying, state.settings) ? NO_PREVIEW : {}),
        previewRequest: state.previewRequest + 1,
      };
    }
    case "render":
      return {
        ...state,
        ...commitSettings(state, state.settings),
        renderRequest: state.renderRequest + 1,
      };
    case "joinSteps": {
      const { past } = state.history;
      const from = past
        .map(({ settings }) => settings)
        .lastIndexOf(action.from);
      if (from < 0) return state;
      // Back where it started, there is no step at all.
      const kept = sameValue(action.from, state.committed) ? from : from + 1;
      if (kept === past.length) return state;
      return {
        ...state,
        history: { ...state.history, past: past.slice(0, kept) },
      };
    }
    case "undo": {
      // An Undo offered for one change (a reset) does nothing once the
      // settings have moved on.
      if (action.expect && !sameValue(state.committed, action.expect)) {
        return state;
      }
      let step = undoHistory(state.history, presentStep(state));
      // It is for the settings: a crop made since is stepped over.
      while (
        action.expect &&
        step &&
        sameValue(step.value.settings, action.expect)
      ) {
        step = undoHistory(step.history, step.value);
      }
      return stepHistory(state, step);
    }
    case "redo":
      return stepHistory(state, redoHistory(state.history, presentStep(state)));
    case "renderStart":
      return { ...state, isRendering: true, renderFailed: false, error: null };
    case "renderDone": {
      const shown = state.trying ?? state.settings;
      return {
        ...state,
        isRendering: false,
        result: action.result,
        resultIndex: action.index,
        resultPalette: action.palette,
        resultSettings: action.settings,
        // A render of the settings dragged to replaces their preview; one
        // of earlier settings leaves a newer preview on screen.
        // Once the render shows what the preview did, or the settings the
        // preview stood in for, the preview has done its job.
        ...(sameValue(action.settings, shown) ||
        (state.previewSettings &&
          sameValue(action.settings, state.previewSettings))
          ? NO_PREVIEW
          : {}),
      };
    }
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
        ...NO_PREVIEW,
      };
    case "previewDone":
      if (state.status !== "ready" || state.source?.animation) return state;
      return {
        ...state,
        preview: action.preview,
        previewSettings: action.settings,
      };
    case "setError":
      return { ...state, error: action.error };
    case "print":
      return { ...state, print: action.print };
    case "saved":
      // A save that finishes after the image changed saved something else;
      // edits made while it ran stay unsaved (they differ from its settings).
      if (action.saved.source !== state.source) return state;
      return {
        ...state,
        savedSettings: action.saved.settings,
        savedSource: action.saved.source,
        ownUnsaved: false,
      };
  }
}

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

/**
 * What the canvas shows for a frame: the processed image, or on a still
 * image, the preview of the settings being dragged or of the option being
 * tried, until a render of the current settings arrives. Never a preview of
 * what the processed image shows already.
 */
export function shownResult(
  state: EditorState,
  frame: number,
): ImageBitmap | null {
  const { preview, previewSettings, resultSettings } = state;
  const settings = state.trying ?? state.settings;
  if (
    preview &&
    !isFrameCurrent({ ...state, settings }, frame) &&
    !(
      previewSettings &&
      resultSettings &&
      sameValue(previewSettings, resultSettings)
    )
  ) {
    return preview;
  }
  return frameResult(state, frame);
}
