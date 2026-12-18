"use client";

import { useEffect, useRef } from "react";
import { RotateCcw } from "lucide-react";
import {
  resetSettings,
  useEditorActions,
  useEditorState,
} from "@/contexts/editor-context";
import { sameValue } from "@/lib/editor/history";
import type { EditorSettings } from "@/lib/editor/settings";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

/**
 * Returns every adjustment to its default at once and offers Undo (the
 * custom palette is kept, like a document).
 */
export function ResetButton({
  onStatusChange,
}: {
  onStatusChange?: (message: string) => void;
}) {
  const { status, settings, committed } = useEditorState();
  const { reset, undo } = useEditorActions();
  const toast = useToast();
  // The toast's Undo stands for that reset only: the toast goes once the
  // settings move on (another change, an undo, the image discarded).
  const resetToast = useRef<{
    after: EditorSettings;
    dismiss: () => void;
  } | null>(null);
  useEffect(() => {
    const shown = resetToast.current;
    if (!shown) return;
    if (status !== "ready" || !sameValue(committed, shown.after)) {
      resetToast.current = null;
      shown.dismiss();
    }
  }, [committed, status]);

  if (status === "empty") return null;

  return (
    <Button
      variant="outline"
      onClick={() => {
        const after = resetSettings(settings);
        if (sameValue(settings, after)) {
          toast({ message: "Adjustments are already at their defaults." });
          return;
        }
        reset();
        const shown = {
          after,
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
    >
      <RotateCcw aria-hidden="true" />
      Reset
    </Button>
  );
}
