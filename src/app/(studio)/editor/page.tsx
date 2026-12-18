"use client";

import { Suspense, useEffect, useState } from "react";
import { GlobalHeader } from "@/components/global-header";
import { Canvas, CANVAS_ID } from "@/components/editor/canvas";
import { CanvasToolbar } from "@/components/editor/canvas-toolbar";
import { ControlPanel } from "@/components/editor/control-panel";
import { REPLACE_INPUT_ID } from "@/components/editor/control-panel-actions";
import { SettingsFromUrl } from "@/components/editor/settings-from-url";
import { ImageDropzone } from "@/components/editor/image-dropzone";
import {
  SAVE_ACTION_ID,
  SAVE_TRIGGER_ID,
} from "@/components/editor/save-button";
import { useCanvasContext } from "@/contexts/canvas-context";
import {
  RENDER_FAILED,
  useEditorActions,
  useEditorState,
} from "@/contexts/editor-context";
import {
  isModalOpen,
  isTextEntry,
  useEditorShortcuts,
} from "@/hooks/use-editor-shortcuts";
import { useImageDrop, useOpenOwnImage } from "@/hooks/use-image-drop";
import { MIN_SCALE } from "@/lib/editor/settings";
import { cn } from "@/lib/utils";

/** Render progress messages, which wait for a burst of renders to settle. */
const RENDER_MESSAGES = new Set([
  "Rendering image.",
  "Rendering animation.",
  "Rendered image is ready.",
  "Animation ready.",
]);

/** How long render messages wait for the renders to settle, in ms. */
const RENDER_ANNOUNCE_MS = 700;

/**
 * What the live region says, and a key that changes with each message, so
 * a message repeated ("Undone." twice, or "Rendered image is ready." after
 * every render) is spoken again. `version` changes for every message the
 * user caused. Render progress is said once it has held for
 * {@link RENDER_ANNOUNCE_MS}, so a run of quick changes (arrow keys on a
 * slider) is announced once, not once per render; anything else at once.
 */
function useLiveText(text: string, immediate: boolean, version: number) {
  const [live, setLive] = useState({ text, key: 0 });
  const message = `${version} ${text}`;
  const [seen, setSeen] = useState(message);
  // A render message waiting for the renders to settle.
  const [waiting, setWaiting] = useState(false);
  if (seen !== message) {
    setSeen(message);
    setWaiting(!immediate);
    if (immediate) setLive({ text, key: live.key + 1 });
  }
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => {
      setWaiting(false);
      setLive((current) => ({ text, key: current.key + 1 }));
    }, RENDER_ANNOUNCE_MS);
    return () => clearTimeout(timer);
  }, [waiting, message, text]);
  return live;
}

export default function EditorPage() {
  const {
    status,
    source,
    result,
    settings,
    history,
    isRendering,
    renderProgress,
    renderFailed,
    error,
    opening,
  } = useEditorState();
  const { setError, commit, undo, redo } = useEditorActions();
  const { setPeeking } = useCanvasContext();
  const openOwn = useOpenOwnImage();
  const drop = useImageDrop();
  // A canvas or toolbar message ("Canvas panned up.") holds only until the
  // image or its render changes; then the render state speaks again.
  const [manual, setManual] = useState<{
    text: string;
    context: unknown;
    id: number;
  }>({ text: "", context: null, id: 0 });
  const context = result ?? source;
  const manualAnnouncement = manual.context === context ? manual.text : "";
  const announce = (text: string) =>
    setManual((current) => ({ text, context, id: current.id + 1 }));
  const ready = status === "ready";

  // Paste an image to open it; over a loaded one, it replaces the image and
  // keeps the settings. Text fields keep their own pastes.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (isTextEntry(event.target) || isModalOpen()) return;
      const files = [...(event.clipboardData?.files ?? [])];
      // An image first; else whatever file it is, so a file without a type
      // gets decoded and any other one gets a clear error.
      const file = files.find((f) => f.type.startsWith("image/")) ?? files[0];
      if (!file) return;
      event.preventDefault();
      void openOwn(file, "paste");
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [openOwn]);

  useEditorShortcuts({
    undo: () => {
      if (!ready || !history.past.length) return;
      undo();
      announce("Undone.");
    },
    redo: () => {
      if (!ready || !history.future.length) return;
      redo();
      announce("Redone.");
    },
    save: () => {
      // The empty editor leaves Cmd/Ctrl+S to the browser.
      if (!ready) return false;
      // A second press saves from the open dialog.
      const action = document.getElementById(SAVE_ACTION_ID);
      if (action) {
        action.click();
        return true;
      }
      const trigger = document.getElementById(SAVE_TRIGGER_ID);
      if (trigger instanceof HTMLButtonElement && !trigger.disabled) {
        trigger.click();
      } else {
        announce("Nothing to save until the image renders.");
      }
      return true;
    },
    open: () =>
      document
        .getElementById(ready ? REPLACE_INPUT_ID : "image-upload")
        ?.click(),
    peek: (on) => {
      setPeeking(on && ready);
      return on && ready;
    },
  });

  // A new image renders on arrival, so its first render says it loaded. The
  // image counts as settled once any render ends (a failed one too), so
  // later renders, retries included, announce themselves plainly.
  const [settledSource, setSettledSource] = useState(source);
  if (source && !isRendering && settledSource !== source) {
    setSettledSource(source);
  }

  // Animations announce the start and end of a render, never each frame.
  // What the user just did ("Undone.") comes first, even mid-render.
  const frames = source?.animation?.frames.length;
  const loaded = frames
    ? `Animated GIF loaded: ${frames} frames.`
    : "Image loaded.";
  const announcement = isRendering
    ? settledSource === source
      ? manualAnnouncement ||
        (frames ? "Rendering animation." : "Rendering image.")
      : `${loaded} Editor controls are now available.`
    : manualAnnouncement ||
      (opening
        ? "Opening image."
        : result
          ? frames
            ? "Animation ready."
            : "Rendered image is ready."
          : source
            ? loaded
            : "");
  const live = useLiveText(
    announcement,
    !RENDER_MESSAGES.has(announcement),
    manualAnnouncement ? manual.id : 0,
  );
  // The alert's render actions are for a failed render only, not for an
  // image that failed to open.
  const renderError = renderFailed && ready && error === RENDER_FAILED;

  // Halved, so a render that ran out of memory has a quarter of the pixels.
  const smallerScale = Math.max(
    MIN_SCALE,
    Math.round(settings.scale * 50) / 100,
  );
  /** Renders again; the alert closes, so focus moves to the canvas. */
  const retry = (update?: { scale: number }) => {
    document.getElementById(CANVAS_ID)?.focus();
    commit(update);
  };

  return (
    <>
      <Suspense fallback={null}>
        <SettingsFromUrl />
      </Suspense>
      <GlobalHeader page="Editor" />
      <h1 tabIndex={-1} className="sr-only">
        PixelSynth editor
      </h1>
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        <span key={live.key}>{live.text}</span>
      </p>

      <div className="lg:h-below-header flex flex-col lg:flex-row">
        <section
          aria-label="Image editor workspace"
          // Pinned on phones only once there is an image to keep in view.
          className={cn(
            "bg-ink flex min-w-0 flex-1 flex-col",
            status === "empty" ? "relative" : "sticky-workspace",
          )}
        >
          {error && (
            <div
              role="alert"
              className="border-danger/40 bg-danger/10 text-paper m-4 mb-0 flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border px-4 py-3 text-sm"
            >
              <p className="min-w-0 flex-1 basis-60">{error}</p>
              <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1">
                {renderError && settings.scale > MIN_SCALE && (
                  <button
                    type="button"
                    onClick={() => retry({ scale: smallerScale })}
                    className={alertAction}
                  >
                    Reduce scale to {Math.round(smallerScale * 100)}%
                  </button>
                )}
                {renderError && (
                  <button
                    type="button"
                    onClick={() => retry()}
                    className={alertAction}
                  >
                    Try again
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className={cn(alertAction, "text-paper-dim")}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
          <div
            className="bg-ink-sunken relative min-h-0 flex-1"
            // Over a loaded image, a drop replaces it and keeps the settings
            // (the empty editor's dropzone takes drops itself).
            {...(ready ? drop.handlers : {})}
          >
            {status === "empty" ? (
              <ImageDropzone />
            ) : (
              <Canvas onStatusChange={announce} />
            )}
            {renderProgress && <RenderProgress {...renderProgress} />}
            {ready && drop.isDragging && (
              <div
                aria-hidden="true"
                className="bg-ink/80 pointer-events-none absolute inset-0 grid place-items-center p-6"
              >
                <span className="reticle text-safelight absolute inset-4" />
                <p className="text-paper text-center text-sm">
                  Drop to replace the image. The settings stay.
                </p>
              </div>
            )}
          </div>
          <CanvasToolbar onStatusChange={announce} />
        </section>

        <ControlPanel
          onStatusChange={announce}
          className="border-line lg:w-80 lg:shrink-0 lg:border-l"
        />
      </div>
    </>
  );
}

const alertAction =
  "text-label text-paper hover:text-paper-hot focus-visible:ring-safelight underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-hidden";

/** Slim bar over the canvas while every frame of an animation renders. */
function RenderProgress({ done, total }: { done: number; total: number }) {
  const label = `Rendering frame ${Math.min(total, done + 1)} of ${total}`;
  return (
    <div className="bg-ink/85 pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-1.5 px-4 pt-2 pb-2.5">
      <span className="text-label text-paper-dim">{label}</span>
      <div
        role="progressbar"
        aria-label="Rendering animation"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={label}
        className="bg-paper/15 h-0.5 overflow-hidden"
      >
        <div
          className="bg-safelight h-full origin-left"
          style={{ transform: `scaleX(${done / total})` }}
        />
      </div>
    </div>
  );
}
