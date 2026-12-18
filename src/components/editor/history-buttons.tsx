"use client";

import { Redo2, Undo2 } from "lucide-react";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";

const iconButton =
  "text-paper-dim hover:text-paper-hot hover:bg-accent focus-visible:ring-safelight grid size-9 place-items-center transition-colors focus-visible:ring-2 focus-visible:outline-none aria-disabled:cursor-default aria-disabled:opacity-45 aria-disabled:hover:bg-transparent aria-disabled:hover:text-paper-dim";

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
  const canUndo = status === "ready" && history.past.length > 0;
  const canRedo = status === "ready" && history.future.length > 0;

  return (
    <>
      <button
        type="button"
        aria-label="Undo"
        aria-keyshortcuts="Meta+Z Control+Z"
        aria-disabled={!canUndo}
        onClick={() => {
          if (!canUndo) return;
          undo();
          onStatusChange?.("Undone.");
        }}
        className={iconButton}
      >
        <Undo2 className="size-4.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Redo"
        aria-keyshortcuts="Shift+Meta+Z Shift+Control+Z Control+Y"
        aria-disabled={!canRedo}
        onClick={() => {
          if (!canRedo) return;
          redo();
          onStatusChange?.("Redone.");
        }}
        className={iconButton}
      >
        <Redo2 className="size-4.5" aria-hidden="true" />
      </button>
    </>
  );
}
