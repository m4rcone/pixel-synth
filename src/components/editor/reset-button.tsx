"use client";

import { useEffect, useRef } from "react";
import { RotateCcw } from "lucide-react";
import {
  resetSettings,
  useEditorActions,
  useEditorState,
} from "@/contexts/editor-context";
import { sameValue } from "@/lib/editor/history";
import type { SourceImage } from "@/lib/editor/load-image";
import type { EditorSettings } from "@/lib/editor/settings";
import { useToast } from "@/components/ui/toast";
import { iconButton } from "./history-buttons";

/**
 * Returns every setting to its default at once and offers Undo (the custom
 * palette is kept, like a document). With nothing to reset it stays
 * focusable (aria-disabled), as undo and redo beside it do.
 */
export function ResetButton({
  onStatusChange,
}: {
  onStatusChange?: (message: string) => void;
}) {
  const { status, source, settings, committed } = useEditorState();
  const { reset, undo } = useEditorActions();
  const toast = useToast();
  // The toast's Undo stands for that reset only: the toast goes once the
  // editor moves on (another change, a crop, an undo, the image discarded).
  const resetToast = useRef<{
    after: EditorSettings;
    on: SourceImage | null;
    dismiss: () => void;
  } | null>(null);
  useEffect(() => {
    const shown = resetToast.current;
    if (!shown) return;
    if (
      status !== "ready" ||
      source !== shown.on ||
      !sameValue(committed, shown.after)
    ) {
      resetToast.current = null;
      shown.dismiss();
    }
  }, [committed, source, status]);

  const after = resetSettings(settings);
  const canReset = status === "ready" && !sameValue(settings, after);

  return (
    <button
      type="button"
      aria-label="Reset"
      title="Reset all adjustments"
      aria-disabled={!canReset}
      onClick={() => {
        if (!canReset) return;
        reset();
        const shown = {
          after,
          on: source,
          dismiss: toast({
            message: "Adjustments reset.",
            action: {
              label: "Undo",
              onClick: () => {
                undo({ expect: after });
                onStatusChange?.("Undone.");
              },
            },
            onClose: () => {
              if (resetToast.current === shown) resetToast.current = null;
            },
          }),
        };
        resetToast.current = shown;
      }}
      className={iconButton}
    >
      <RotateCcw className="size-4.5" aria-hidden="true" />
    </button>
  );
}
