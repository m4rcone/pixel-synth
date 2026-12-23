"use client";

import { Redo2, Undo2 } from "lucide-react";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useEditorTexts } from "@/i18n/texts";

/** The top bar's icon buttons. */
export const iconButton =
  "text-fg hover:text-fg-strong hover:bg-hover focus-visible:outline-focus grid size-9 shrink-0 place-items-center rounded-full transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-45 aria-disabled:cursor-default aria-disabled:opacity-45 aria-disabled:hover:bg-transparent aria-disabled:hover:text-fg-muted";

/**
 * Undo and redo for the settings (also Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z).
 * With nothing to step they stay focusable (aria-disabled), so pressing
 * Undo until the start never drops focus to the page.
 */
export function HistoryButtons({
  onStatusChange,
}: {
  onStatusChange?: (message: string) => void;
}) {
  const { status, history } = useEditorState();
  const { undo, redo } = useEditorActions();
  const { bar, says } = useEditorTexts();
  const canUndo = status === "ready" && history.past.length > 0;
  const canRedo = status === "ready" && history.future.length > 0;

  return (
    <>
      <button
        type="button"
        aria-label={bar.undo}
        title={bar.undo}
        aria-keyshortcuts="Meta+Z Control+Z"
        aria-disabled={!canUndo}
        onClick={() => {
          if (!canUndo) return;
          undo();
          onStatusChange?.(says.undone);
        }}
        className={iconButton}
      >
        <Undo2 className="size-4.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={bar.redo}
        title={bar.redo}
        aria-keyshortcuts="Shift+Meta+Z Shift+Control+Z Control+Y"
        aria-disabled={!canRedo}
        onClick={() => {
          if (!canRedo) return;
          redo();
          onStatusChange?.(says.redone);
        }}
        className={iconButton}
      >
        <Redo2 className="size-4.5" aria-hidden="true" />
      </button>
    </>
  );
}
