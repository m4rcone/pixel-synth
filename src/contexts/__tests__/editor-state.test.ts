import { describe, expect, it } from "vitest";
import { openedImage, partOf, type SourceImage } from "@/lib/editor/load-image";
import {
  currentFrames,
  editorReducer as reducer,
  initialEditorState as initial,
  isFrameCurrent,
  shownResult,
  type EditorState,
} from "../editor-reducer";

const bitmap = () =>
  ({ width: 4, height: 4, close() {} }) as unknown as ImageBitmap;
const pixels = { data: new Uint8ClampedArray(64), width: 4, height: 4 };
const still: SourceImage = { bitmap: bitmap(), pixels, name: "still.png" };
const animated: SourceImage = {
  ...still,
  animation: {
    frames: [pixels, pixels, pixels],
    delays: [100, 100, 100],
    loop: 0,
    bitmaps: [bitmap(), bitmap(), bitmap()],
  },
};

const loaded = (source: SourceImage, own = true) =>
  reducer(initial, { type: "load", source, next: null, own });

describe("saving waits for the current render", () => {
  it("counts a still result once it shows the current settings", () => {
    let state = loaded(still);
    expect(isFrameCurrent(state, 0)).toBe(false);
    const first = state.settings;
    state = reducer(state, { type: "renderStart" });
    state = reducer(state, {
      type: "renderDone",
      result: bitmap(),
      index: 0,
      palette: null,
      settings: first,
    });
    expect(isFrameCurrent(state, 0)).toBe(true);

    // A change leaves the result on screen out of date until its render.
    state = reducer(state, {
      type: "update",
      update: { diffusion: 0.5 },
      render: true,
    });
    expect(isFrameCurrent(state, 0)).toBe(false);
    state = reducer(state, { type: "renderFailed", error: "Failed" });
    expect(isFrameCurrent(state, 0)).toBe(false);
    // A render of older settings doesn't count either.
    state = reducer(state, {
      type: "renderDone",
      result: bitmap(),
      index: 0,
      palette: null,
      settings: first,
    });
    expect(isFrameCurrent(state, 0)).toBe(false);
  });

  it("saves an animation as a GIF only once every frame is current", () => {
    let state = loaded(animated);
    const first = state.settings;
    const frames = (
      done: [number, ImageBitmap][],
      progress: { done: number; total: number } | null,
    ) =>
      reducer(state, {
        type: "framesRendered",
        frames: done,
        shown: 1,
        palette: null,
        progress,
        settings: state.settings,
      });

    state = frames([[1, bitmap()]], { done: 1, total: 3 });
    // The shown frame renders first and can be saved as a PNG right away.
    expect(isFrameCurrent(state, 1)).toBe(true);
    expect(isFrameCurrent(state, 0)).toBe(false);
    expect(currentFrames(state)).toBeNull();
    state = frames(
      [
        [0, bitmap()],
        [2, bitmap()],
      ],
      null,
    );
    expect(currentFrames(state)).toHaveLength(3);

    // Frames of the previous settings never mix into a GIF.
    state = reducer(state, {
      type: "update",
      update: { diffusion: 0.5 },
      render: true,
    });
    expect(state.settings).not.toBe(first);
    expect(currentFrames(state)).toBeNull();
    state = frames([[1, bitmap()]], { done: 1, total: 3 });
    expect(isFrameCurrent(state, 1)).toBe(true);
    expect(isFrameCurrent(state, 0)).toBe(false);
    expect(currentFrames(state)).toBeNull();
  });

  it("compares settings by value, so a change undone in a drag counts as current", () => {
    let state = loaded(animated, false);
    const { diffusion } = state.settings;
    state = reducer(state, {
      type: "framesRendered",
      frames: [
        [0, bitmap()],
        [1, bitmap()],
        [2, bitmap()],
      ],
      shown: 0,
      palette: null,
      progress: null,
      settings: state.settings,
    });
    // A slider dragged away and back: two updates, no commit, no render.
    for (const value of [0.5, diffusion]) {
      state = reducer(state, {
        type: "update",
        update: { diffusion: value },
        render: false,
      });
    }
    expect(isFrameCurrent(state, 0)).toBe(true);
    expect(currentFrames(state)).toHaveLength(3);
    expect(state.unsaved).toBe(false);
  });

  it("flags a failed render until another starts", () => {
    let state = loaded(still);
    state = reducer(state, { type: "renderStart" });
    state = reducer(state, { type: "renderFailed", error: "Failed" });
    expect(state.renderFailed).toBe(true);
    // Dismissing the message doesn't make the render succeed.
    state = reducer(state, { type: "setError", error: null });
    expect(state.renderFailed).toBe(true);
    expect(reducer(state, { type: "renderStart" }).renderFailed).toBe(false);
    expect(reducer(state, { type: "discard" }).renderFailed).toBe(false);
    expect(
      reducer(state, { type: "load", source: still, next: null, own: false })
        .renderFailed,
    ).toBe(false);
  });
});

describe("unsaved work", () => {
  it("starts with the user's own image, not with a sample", () => {
    expect(loaded(still, true).unsaved).toBe(true);
    expect(loaded(still, false).unsaved).toBe(false);
  });

  it("counts adjustments and resets until they are saved", () => {
    let state = loaded(still, false);
    state = reducer(state, {
      type: "update",
      update: { diffusion: 0.5 },
      render: false,
    });
    expect(state.unsaved).toBe(true);
    state = reducer(state, {
      type: "saved",
      saved: { source: still, settings: state.settings },
    });
    expect(state.unsaved).toBe(false);
    state = reducer(state, { type: "reset" });
    expect(state.unsaved).toBe(true);
    expect(reducer(state, { type: "discard" }).unsaved).toBe(false);
  });

  it("compares with the saved settings, by value", () => {
    let state = loaded(still, false);
    const { diffusion } = state.settings;
    for (const [value, unsaved] of [
      [0.5, true],
      [diffusion, false],
    ] as const) {
      state = reducer(state, {
        type: "update",
        update: { diffusion: value },
        render: true,
      });
      expect(state.unsaved).toBe(unsaved);
    }
    // A reset back to the loaded settings loses nothing either.
    state = reducer(state, {
      type: "update",
      update: { diffusion: 0.5 },
      render: true,
    });
    expect(reducer(state, { type: "reset" }).unsaved).toBe(false);
  });

  it("keeps edits made while a save ran unsaved", () => {
    let state = loaded(still, true);
    const saving = { source: still, settings: state.settings };
    state = reducer(state, {
      type: "update",
      update: { diffusion: 0.5 },
      render: true,
    });
    state = reducer(state, { type: "saved", saved: saving });
    // The image itself is saved; the later edit is not.
    expect(state.ownUnsaved).toBe(false);
    expect(state.unsaved).toBe(true);
  });

  it("ignores a save that finishes after the image was replaced", () => {
    const saving = { source: still, settings: initial.settings };
    let state = reducer(initial, { type: "discard" });
    state = reducer(state, {
      type: "load",
      source: animated,
      next: null,
      own: true,
    });
    expect(reducer(state, { type: "saved", saved: saving })).toBe(state);
  });

  it("ignores settings applied before there is an image", () => {
    const state = reducer(initial, {
      type: "update",
      update: { diffusion: 0.5 },
      render: false,
    });
    expect(state.unsaved).toBe(false);
  });
});

it("a loaded image ends the opening state", () => {
  const opening = reducer(initial, { type: "opening", opening: true });
  expect(opening.opening).toBe(true);
  expect(
    reducer(opening, { type: "load", source: still, next: null, own: true })
      .opening,
  ).toBe(false);
});

describe("the print size", () => {
  it("belongs to the document: kept across images, outside undo and unsaved work", () => {
    let state = loaded(still, false);
    const print = { width: 200, unit: "mm" } as const;
    state = reducer(state, { type: "print", print });
    expect(state.print).toEqual(print);
    // Not a setting: nothing to undo, nothing unsaved, no render.
    expect(state.history).toEqual(loaded(still, false).history);
    expect(state.unsaved).toBe(false);
    expect(state.renderRequest).toBe(loaded(still, false).renderRequest);

    state = reducer(state, { type: "reset" });
    expect(state.print).toEqual(print);
    state = reducer(state, {
      type: "load",
      source: animated,
      next: null,
      own: true,
    });
    expect(state.print).toEqual(print);
    state = reducer(state, { type: "discard" });
    expect(state.print).toEqual(print);
    state = reducer(state, { type: "print", print: null });
    expect(state.print).toBeNull();
  });
});

describe("undo and redo", () => {
  const commit = (
    state: ReturnType<typeof loaded>,
    update: { diffusion: number },
  ) => reducer(state, { type: "update", update, render: true });

  it("steps back and forth through commits, rendering each step", () => {
    let state = loaded(still, false);
    const start = state.settings;
    state = commit(state, { diffusion: 0.5 });
    state = commit(state, { diffusion: 0.25 });
    expect(state.history.past).toHaveLength(2);

    const request = state.renderRequest;
    state = reducer(state, { type: "undo" });
    expect(state.settings.diffusion).toBe(0.5);
    expect(state.renderRequest).toBe(request + 1);
    state = reducer(state, { type: "undo" });
    expect(state.settings).toEqual(start);
    // Nothing left to undo: nothing changes, nothing renders.
    expect(reducer(state, { type: "undo" })).toBe(state);

    state = reducer(state, { type: "redo" });
    expect(state.settings.diffusion).toBe(0.5);
    // A new commit drops the steps ahead.
    state = commit(state, { diffusion: 0.75 });
    expect(state.history.future).toHaveLength(0);
    expect(reducer(state, { type: "redo" })).toBe(state);
  });

  it("records one step per drag, and none for a retry", () => {
    let state = loaded(still, false);
    for (const diffusion of [0.9, 0.8, 0.7]) {
      state = reducer(state, {
        type: "update",
        update: { diffusion },
        render: false,
      });
    }
    state = reducer(state, { type: "render" });
    expect(state.history.past).toHaveLength(1);
    state = reducer(state, { type: "render" });
    expect(state.history.past).toHaveLength(1);

    // Undone mid-drag, it steps back from the committed settings.
    state = reducer(state, {
      type: "update",
      update: { diffusion: 0.1 },
      render: false,
    });
    state = reducer(state, { type: "undo" });
    expect(state.settings.diffusion).toBe(initial.settings.diffusion);
  });

  it("joins the steps of one gesture", () => {
    // A double-click on a slider: its first click moved the knob, then the
    // reset takes it to the default.
    let state = commit(loaded(still, false), { diffusion: 0.5 });
    const from = state.committed;
    state = commit(state, { diffusion: 0.8 });
    state = commit(state, { diffusion: 0.81 });
    state = commit(state, { diffusion: 1 });
    expect(state.history.past).toHaveLength(4);
    state = reducer(state, { type: "joinSteps", from });
    expect(state.settings.diffusion).toBe(1);
    expect(state.history.past).toHaveLength(2);
    expect(reducer(state, { type: "undo" }).settings).toBe(from);

    // Already joined, or nothing committed since: nothing changes.
    expect(reducer(state, { type: "joinSteps", from })).toBe(state);
    expect(reducer(state, { type: "joinSteps", from: state.committed })).toBe(
      state,
    );
  });

  it("leaves no step for a gesture that ends where it started", () => {
    let state = commit(loaded(still, false), { diffusion: 0.5 });
    const from = state.committed;
    state = commit(state, { diffusion: 0.8 });
    state = commit(state, { diffusion: 0.5 });
    state = reducer(state, { type: "joinSteps", from });
    expect(state.settings.diffusion).toBe(0.5);
    expect(state.history.past).toHaveLength(1);
    expect(reducer(state, { type: "undo" }).settings.diffusion).toBe(1);
  });

  it("undoes a reset and a preset, keeps history for a replaced image and forgets it on discard", () => {
    let state = loaded(still, false);
    state = commit(state, { diffusion: 0.5 });
    state = reducer(state, { type: "reset" });
    state = reducer(state, { type: "undo" });
    expect(state.settings.diffusion).toBe(0.5);

    // Another image replaces this one with a preset: one more step.
    const steps = state.history.past.length;
    state = reducer(state, {
      type: "load",
      source: animated,
      next: { name: "test", settings: () => ({ scale: 0.25 }) },
      own: true,
    });
    expect(state.settings).toMatchObject({ diffusion: 0.5, scale: 0.25 });
    expect(state.history.past).toHaveLength(steps + 1);
    state = reducer(state, { type: "undo" });
    expect(state.settings.scale).toBe(initial.settings.scale);

    state = reducer(state, { type: "discard" });
    expect(state.history).toEqual({ past: [], future: [] });
  });

  it("records nothing before an image", () => {
    const state = reducer(initial, {
      type: "update",
      update: { diffusion: 0.5 },
      render: true,
    });
    expect(state.history.past).toHaveLength(0);
    expect(state.committed).toBe(state.settings);
    expect(reducer(state, { type: "undo" })).toBe(state);
  });
});

/** `state` with a render of `settings` (its own, by default) done. */
const rendered = (state: EditorState, settings = state.settings) =>
  reducer(reducer(state, { type: "renderStart" }), {
    type: "renderDone",
    result: bitmap(),
    index: 0,
    palette: null,
    settings,
  });
/** A preview of `settings` (the current ones, by default) arrived. */
const previewed = (state: EditorState, settings = state.settings) =>
  reducer(state, { type: "previewDone", preview: bitmap(), settings });

describe("a crop", () => {
  const corner = { turns: 1, mirrored: false, x: 0, y: 0, width: 3, height: 2 };
  const middle = { ...corner, turns: 0, x: 1, y: 1, width: 2 };
  const crop = (state: EditorState, to: typeof corner | null) =>
    reducer(state, { type: "crop", source: partOf(state.source!, to) });
  const commit = (state: EditorState, diffusion: number) =>
    reducer(state, { type: "update", update: { diffusion }, render: true });
  const undo = (state: EditorState) => reducer(state, { type: "undo" });
  const redo = (state: EditorState) => reducer(state, { type: "redo" });
  const rendered = (state: EditorState) =>
    reducer(state, {
      type: "renderDone",
      result: bitmap(),
      index: 0,
      palette: null,
      settings: state.settings,
    });

  it("is a part of the image opened, whatever was cropped before", () => {
    const part = partOf(still, corner);
    expect(part.pixels).toMatchObject({ width: 3, height: 2 });
    expect(part.part).toEqual({ of: still, crop: corner });
    expect(part.bitmap).toBe(still.bitmap);
    // Of the image, not of the part: a crop is always one deep.
    expect(partOf(part, middle).part).toEqual({ of: still, crop: middle });
    expect(partOf(part, null)).toBe(still);
    expect(openedImage(part)).toBe(still);
    expect(openedImage(still)).toBe(still);
    // An animation keeps its frames and their times.
    expect(partOf(animated, corner).animation).toBe(animated.animation);
  });

  it("is a step to undo among the settings', and renders the part", () => {
    let state = rendered(commit(rendered(loaded(still)), 0.5));
    const renders = state.renderRequest;
    state = crop(state, corner);
    // Nothing of the whole image shows as the part of it.
    expect(state).toMatchObject({ result: null, resultSettings: null });
    expect(state.renderRequest).toBe(renders + 1);
    expect(state.settings.diffusion).toBe(0.5);
    const part = state.source;
    state = commit(rendered(state), 0.25);
    expect(state.history.past).toHaveLength(3);

    state = undo(state);
    expect(state.settings.diffusion).toBe(0.5);
    expect(state.source).toBe(part);
    expect(state.result).not.toBeNull();
    state = undo(state);
    expect(state.settings.diffusion).toBe(0.5);
    expect(state.source).toBe(still);
    expect(state.result).toBeNull();
    state = undo(state);
    expect(state.settings.diffusion).toBe(1);
    expect(state.source).toBe(still);

    state = redo(redo(state));
    expect(state.source).toBe(part);
    expect(state.settings.diffusion).toBe(0.5);
    state = redo(state);
    expect(state.source).toBe(part);
    expect(state.settings.diffusion).toBe(0.25);
    // The same part again is no step.
    expect(reducer(state, { type: "crop", source: part! })).toBe(state);
  });

  it("starts an animation's frames over", () => {
    let state = reducer(loaded(animated), {
      type: "framesRendered",
      frames: [0, 1, 2].map((i) => [i, bitmap()]),
      shown: 1,
      palette: null,
      progress: null,
      settings: initial.settings,
    });
    expect(currentFrames(state)).toHaveLength(3);
    state = crop(state, corner);
    // Each frame shows undithered until its render, none as it was cut.
    expect(currentFrames(state)).toBeNull();
    expect([0, 1, 2].map((frame) => shownResult(state, frame))).toEqual([
      null,
      null,
      null,
    ]);
  });

  it("is unsaved work, until it is saved or undone", () => {
    let state = loaded(still, false);
    expect(state.unsaved).toBe(false);
    state = crop(state, corner);
    expect(state.unsaved).toBe(true);
    expect(undo(state).unsaved).toBe(false);
    const saved = { source: state.source!, settings: state.settings };
    state = reducer(state, { type: "saved", saved });
    expect(state.unsaved).toBe(false);
    expect(undo(state).unsaved).toBe(true);
    // Saved while another part took its place: not what is on screen.
    state = crop(state, middle);
    state = reducer(state, { type: "saved", saved });
    expect(state.unsaved).toBe(true);
  });

  it("is stepped over by an Undo offered for the settings", () => {
    // A work brought its recipe over the image, then it was cropped, twice.
    const before = rendered(commit(loaded(still), 0.5));
    const other: SourceImage = { ...still, name: "work.png" };
    let state = reducer(before, {
      type: "load",
      source: other,
      next: { name: "work", settings: () => ({ diffusion: 0.25 }) },
      own: false,
    });
    const brought = state.settings;
    state = crop(crop(rendered(state), corner), middle);
    const undone = reducer(state, { type: "undo", expect: brought });
    expect(undone.settings).toEqual(before.settings);
    expect(openedImage(undone.source!)).toBe(other);
    // The next step back is the one before it.
    expect(undo(undone).settings.diffusion).toBe(1);
    // Not once the settings moved on.
    const moved = commit(state, 0.75);
    expect(reducer(moved, { type: "undo", expect: brought })).toBe(moved);
    // Nor with nothing but crops to step over.
    const cropped = crop(loaded(still), corner);
    expect(reducer(cropped, { type: "undo", expect: cropped.committed })).toBe(
      cropped,
    );
  });

  it("is still unsaved when its image comes back", () => {
    const sample = crop(loaded(still, false), corner);
    expect(sample.unsaved).toBe(true);
    const back = (from: EditorState) =>
      reducer(
        reducer(from, {
          type: "load",
          source: animated,
          next: null,
          own: false,
        }),
        {
          type: "load",
          source: from.source!,
          next: null,
          own: from.ownUnsaved,
          saved: { source: from.savedSource!, settings: from.savedSettings! },
        },
      );
    expect(back(sample).source).toBe(sample.source);
    expect(back(sample).unsaved).toBe(true);
    // And without the crop it is a sample as it came.
    expect(crop(back(sample), null).unsaved).toBe(false);
    expect(back(loaded(still, false)).unsaved).toBe(false);
    // Settings too: another image takes them, and they come back unsaved.
    expect(back(commit(loaded(still, false), 0.5)).unsaved).toBe(true);
    // Saved with its crop, it comes back saved.
    const saved = { source: sample.source!, settings: sample.settings };
    expect(back(reducer(sample, { type: "saved", saved })).unsaved).toBe(false);
  });

  it("stays through a reset, and goes with its image", () => {
    let state = commit(crop(commit(loaded(still), 0.5), corner), 0.25);
    const part = state.source;
    state = reducer(state, { type: "reset" });
    expect(state.source).toBe(part);

    // Another image takes the settings and their steps, not the crop's.
    const other: SourceImage = { ...still, name: "other.png" };
    state = reducer(state, {
      type: "load",
      source: other,
      next: null,
      own: true,
    });
    expect(state.source).toBe(other);
    const seen = [state.settings.diffusion];
    while (state.history.past.length) {
      state = undo(state);
      expect(state.source).toBe(other);
      seen.push(state.settings.diffusion);
    }
    // Reset, then 0.25, then 0.5: no step where nothing changes.
    expect(seen).toEqual([1, 0.25, 0.5, 1]);
    while (state.history.future.length) {
      state = redo(state);
      expect(state.source).toBe(other);
      seen.push(state.settings.diffusion);
    }
    expect(seen).toEqual([1, 0.25, 0.5, 1, 0.5, 0.25, 1]);
  });

  it("leaves no step ahead on another image either", () => {
    let state = undo(undo(crop(commit(loaded(still), 0.5), corner)));
    expect(state.history.future).toHaveLength(2);
    const other: SourceImage = { ...still, name: "other.png" };
    state = reducer(state, {
      type: "load",
      source: other,
      next: null,
      own: true,
    });
    expect(state.history.future).toHaveLength(1);
    state = redo(state);
    expect(state).toMatchObject({
      source: other,
      settings: { diffusion: 0.5 },
    });
  });

  it("waits for an image", () => {
    const action = { type: "crop", source: still } as const;
    expect(reducer(initial, action)).toBe(initial);
  });
});

describe("previews while a control is dragged", () => {
  const drag = (state: EditorState, diffusion: number) =>
    reducer(state, { type: "update", update: { diffusion }, render: false });

  it("asks for one per drag step, on a still image only", () => {
    expect(drag(initial, 0.5).previewRequest).toBe(0);
    let state = drag(drag(rendered(loaded(still)), 0.5), 0.4);
    expect(state.previewRequest).toBe(2);
    // A commit renders instead.
    state = reducer(state, {
      type: "update",
      update: { diffusion: 0.3 },
      render: true,
    });
    expect(state.previewRequest).toBe(2);
    // Animations render every frame: no previews.
    expect(drag(rendered(loaded(animated)), 0.5).previewRequest).toBe(0);
    expect(previewed(loaded(animated)).preview).toBeNull();
    expect(previewed(initial).preview).toBeNull();
  });

  it("shows the preview until a render of the current settings arrives", () => {
    let state = rendered(loaded(still));
    const result = state.result;
    const first = state.settings;
    state = previewed(drag(state, 0.5));
    const preview = state.preview;
    expect(shownResult(state, 0)).toBe(preview);
    // Dragged back where it started: the result shows those settings.
    expect(shownResult(drag(state, first.diffusion), 0)).toBe(result);

    // Released: a render of earlier settings leaves the newer preview.
    state = reducer(state, { type: "render" });
    state = rendered(state, first);
    expect(shownResult(state, 0)).toBe(preview);
    state = rendered(state);
    expect(state.preview).toBeNull();
    expect(shownResult(state, 0)).toBe(state.result);
  });

  it("never stands in for a result that shows its settings already", () => {
    let state = rendered(loaded(still));
    // Dragged to 0.5 and released: its preview arrives after the render.
    state = drag(state, 0.5);
    const dragged = state.settings;
    state = rendered(reducer(state, { type: "render" }));
    state = previewed(state, dragged);
    // The next change renders; the result, at full size, stays on screen.
    state = reducer(state, {
      type: "update",
      update: { diffusion: 0.2 },
      render: true,
    });
    expect(state.preview).not.toBeNull();
    expect(shownResult(state, 0)).toBe(state.result);

    // A render that catches up with a preview frees it.
    state = previewed(drag(state, 0.1));
    const latest = state.settings;
    state = drag(state, 0.05);
    state = rendered(state, latest);
    expect(state.preview).toBeNull();
  });

  it("drops the preview when the settings jump or the image goes", () => {
    let base = drag(rendered(loaded(still)), 0.5);
    base = reducer(base, { type: "render" });
    base = rendered(base);
    base = previewed(drag(base, 0.2));
    expect(base.preview).not.toBeNull();
    for (const action of [
      { type: "undo" },
      { type: "reset" },
      { type: "renderFailed", error: "Failed" },
      { type: "discard" },
      { type: "load", source: still, next: null, own: true },
    ] as const) {
      const after = reducer(base, action);
      expect(after.preview, action.type).toBeNull();
      expect(after.previewSettings, action.type).toBeNull();
      // Request counts only grow, so an effect never sees an old value.
      expect(after.previewRequest).toBe(base.previewRequest);
    }
  });
});

describe("an option tried on the image", () => {
  const attempt = (
    state: EditorState,
    update: Partial<EditorState["settings"]> | null,
  ) => reducer(state, { type: "try", update });

  it("shows on the image and changes nothing else", () => {
    const before = rendered(loaded(still, false));
    const tried = attempt(before, { algorithm: "atkinson" });
    expect(tried.trying).toEqual({ ...before.settings, algorithm: "atkinson" });
    expect(tried).toMatchObject({
      previewRequest: before.previewRequest + 1,
      renderRequest: before.renderRequest,
      unsaved: false,
    });
    expect(tried.settings).toBe(before.settings);
    expect(tried.committed).toBe(before.committed);
    expect(tried.history).toBe(before.history);
    // The panel, a save and a link know nothing of it.
    expect(isFrameCurrent(tried, 0)).toBe(true);

    // Until its preview arrives, the image is as it was.
    expect(shownResult(tried, 0)).toBe(before.result);
    const shown = previewed(tried, tried.trying!);
    expect(shownResult(shown, 0)).toBe(shown.preview);

    // From one option to the next, never back to the first in between.
    const next = attempt(shown, { algorithm: "stucki" });
    expect(shownResult(next, 0)).toBe(shown.preview);
    // Off the options, or on the one chosen already, the image as it was.
    expect(shownResult(attempt(next, {}), 0)).toBe(before.result);

    // And from there to another option, not the last one tried again.
    const apart = attempt(attempt(next, {}), { algorithm: "burkes" });
    expect(shownResult(apart, 0)).toBe(before.result);

    const closed = attempt(next, null);
    expect(shownResult(closed, 0)).toBe(before.result);
    expect(closed).toMatchObject({ trying: null, preview: null });
    expect(attempt(closed, null)).toBe(closed);
  });

  it("stays on the image once chosen, until its render", () => {
    let state = attempt(rendered(loaded(still)), { algorithm: "atkinson" });
    state = previewed(state, state.trying!);
    const { preview } = state;
    state = reducer(state, {
      type: "update",
      update: { algorithm: "atkinson" },
      render: true,
    });
    // The list closes right after.
    state = attempt(state, null);
    expect(state.trying).toBeNull();
    expect(state.settings.algorithm).toBe("atkinson");
    expect(state.history.past).toHaveLength(1);
    expect(shownResult(state, 0)).toBe(preview);
    state = rendered(state);
    expect(state.preview).toBeNull();
    expect(shownResult(state, 0)).toBe(state.result);
  });

  it("stays on the image through a render of the settings under it", () => {
    let state = reducer(rendered(loaded(still)), {
      type: "update",
      update: { diffusion: 0.5 },
      render: true,
    });
    state = attempt(state, { algorithm: "atkinson" });
    state = rendered(previewed(state, state.trying!));
    expect(shownResult(state, 0)).toBe(state.preview);
    expect(state.preview).not.toBeNull();
    expect(shownResult(attempt(state, null), 0)).toBe(state.result);
  });

  it("goes with the settings it was tried on, and waits for a still", () => {
    const tried = attempt(rendered(loaded(still)), { algorithm: "stucki" });
    for (const action of [
      { type: "reset" },
      { type: "discard" },
      { type: "load", source: still, next: null, own: true },
      { type: "update", update: { diffusion: 0.5 }, render: false },
    ] as const) {
      expect(reducer(tried, action).trying, action.type).toBeNull();
    }
    const moving = rendered(loaded(animated));
    expect(attempt(moving, { algorithm: "stucki" })).toBe(moving);
    expect(attempt(initial, { algorithm: "stucki" })).toBe(initial);
  });
});
