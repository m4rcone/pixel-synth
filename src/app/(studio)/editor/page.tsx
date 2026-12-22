"use client";

import { Suspense, useEffect, useState } from "react";
import { Canvas, CANVAS_ID } from "@/components/editor/canvas";
import { BusyChip, CanvasToolbar } from "@/components/editor/canvas-toolbar";
import {
  CONTROL_PANEL_ID,
  ControlPanel,
} from "@/components/editor/control-panel";
import { EditorBar, PANEL_TOGGLE_ID } from "@/components/editor/editor-bar";
import {
  REPLACE_INPUT_ID,
  UPLOAD_INPUT_ID,
} from "@/components/editor/image-menu";
import { SiteHeader } from "@/components/site-header";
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
import { MIN_SCALE, renderSize, resolveScale } from "@/lib/editor/settings";
import { cn } from "@/lib/utils";

/** Where the control panel is a column beside the image, which can go. */
const WIDE = "(min-width: 64rem)";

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
  const isDragging = useImageDrop();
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

  // From lg the control panel can go, for a wider view of the image. Kept in
  // memory only: it is back on the next visit. Without an image there is
  // nothing to adjust, so it is out, and slides in as one opens.
  const [panelHidden, setPanelHidden] = useState(false);
  const panelOut = panelHidden || !ready;
  const togglePanel = () => {
    const panel = document.getElementById(CONTROL_PANEL_ID);
    // Focus in the panel would fall to the page: it moves to the toggle, and
    // from a menu the panel opened too, which closes as the focus leaves it.
    if (
      !panelHidden &&
      (panel?.contains(document.activeElement) ||
        panel?.querySelector('[aria-haspopup="dialog"][aria-expanded="true"]'))
    ) {
      document.getElementById(PANEL_TOGGLE_ID)?.focus();
    }
    setPanelHidden(!panelHidden);
  };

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
        .getElementById(ready ? REPLACE_INPUT_ID : UPLOAD_INPUT_ID)
        ?.click(),
    peek: (on) => {
      setPeeking(on && ready);
      return on && ready;
    },
    togglePanel: () => {
      // Below lg the panel sits under the image, in tabs, and stays.
      if (!ready || !window.matchMedia(WIDE).matches) return;
      // An open list keeps the keyboard, as the browser's own do.
      if (document.querySelector('[role="listbox"]')) return;
      togglePanel();
      announce(panelHidden ? "Control panel shown." : "Control panel hidden.");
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

  // Half as large, so a render that ran out of memory has a quarter of the
  // pixels; none at the smallest size.
  const scale = source ? resolveScale(settings.scale, source.pixels) : 1;
  const smaller = {
    scale: Math.max(MIN_SCALE, Math.round(scale * 50) / 100),
  };
  const smallerSize =
    source && scale > MIN_SCALE
      ? renderSize(source.pixels, { ...settings, ...smaller })
      : null;
  /** Renders again; the alert closes, so focus moves to the canvas. */
  const retry = (update?: { scale: number }) => {
    document.getElementById(CANVAS_ID)?.focus();
    commit(update);
  };

  return (
    <div className="compact-header">
      <Suspense fallback={null}>
        <SettingsFromUrl />
      </Suspense>
      <SiteHeader current="editor" nav="lg">
        <EditorBar
          onStatusChange={announce}
          panelHidden={panelOut}
          onTogglePanel={togglePanel}
        />
      </SiteHeader>
      <main
        id="main-content"
        tabIndex={-1}
        // Painted inside itself, not `overflow: hidden`: a focus in the panel
        // on its way in must not scroll it there.
        className={cn(
          "lg:h-below-header flex flex-col focus:outline-hidden lg:flex-row lg:contain-paint",
          !ready && "min-h-below-header",
        )}
      >
        <h1 tabIndex={-1} className="sr-only">
          PixelSynth editor
        </h1>
        <p aria-live="polite" aria-atomic="true" className="sr-only">
          <span key={live.key}>{live.text}</span>
        </p>

        <section
          aria-label="Image editor workspace"
          // Pinned on phones only once there is an image to keep in view.
          className={cn(
            "bg-well flex min-w-0 flex-1 flex-col overflow-hidden",
            status === "empty" ? "relative" : "sticky-workspace",
          )}
        >
          {error && (
            <div
              role="alert"
              className="bg-raised text-fg border-danger m-3 mb-0 flex flex-wrap items-start justify-between gap-x-4 gap-y-2 rounded-xl border-l-4 px-4 py-3 text-sm sm:m-4 sm:mb-0"
            >
              <p className="min-w-0 flex-1 basis-60">{error}</p>
              <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1">
                {renderError && smallerSize && (
                  <button
                    type="button"
                    onClick={() => retry(smaller)}
                    className={alertAction}
                  >
                    Reduce size to {smallerSize.width} × {smallerSize.height} px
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
                  className={cn(alertAction, "text-fg-muted")}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
          <div
            className={cn(
              "relative min-h-0 flex-1",
              // The start fills it, and on a short screen scrolls.
              status === "empty" && "flex flex-col lg:overflow-y-auto",
            )}
          >
            {status === "empty" ? (
              <ImageDropzone isDragging={isDragging} />
            ) : (
              <Canvas onStatusChange={announce} />
            )}
            {renderProgress && <RenderProgress {...renderProgress} />}
            {ready && <BusyChip />}
            {ready && isDragging && (
              <div
                aria-hidden="true"
                className="bg-surface/80 pointer-events-none absolute inset-0 grid place-items-center p-6"
              >
                <span className="border-accent absolute inset-3 rounded-lg border-2 border-dashed" />
                <p className="text-fg-strong text-center text-sm font-medium">
                  Drop to replace the image. The settings stay.
                </p>
              </div>
            )}
          </div>
          {status !== "empty" && <CanvasToolbar onStatusChange={announce} />}
        </section>

        <ControlPanel
          onStatusChange={announce}
          // It slides past the right edge as the image takes its room; once
          // out, nothing in it can be reached.
          className={cn(
            "border-line lg:w-90 lg:shrink-0 lg:border-l lg:transition-[margin,visibility] lg:duration-300 lg:ease-in-out",
            panelOut && "lg:invisible lg:-mr-90",
            !ready && "max-lg:hidden",
          )}
        />
      </main>
    </div>
  );
}

const alertAction =
  "text-label text-accent-fg hover:text-fg-strong focus-visible:outline-focus rounded-sm underline underline-offset-4 outline-none focus-visible:outline-2";

/** Slim bar over the canvas while every frame of an animation renders. */
function RenderProgress({ done, total }: { done: number; total: number }) {
  const label = `Rendering frame ${Math.min(total, done + 1)} of ${total}`;
  return (
    <div className="bg-surface/85 pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-1.5 px-4 pt-2 pb-2.5">
      <span className="text-label text-fg">{label}</span>
      <div
        role="progressbar"
        aria-label="Rendering animation"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={label}
        className="bg-fg/15 h-0.5 overflow-hidden"
      >
        <div
          className="bg-fg h-full origin-left"
          style={{ transform: `scaleX(${done / total})` }}
        />
      </div>
    </div>
  );
}
