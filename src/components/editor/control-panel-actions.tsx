"use client";

import { useEffect, useRef } from "react";
import { useCanvasContext } from "@/contexts/canvas-context";
import {
  resetSettings,
  useEditorActions,
  useEditorState,
} from "@/contexts/editor-context";
import { useOpenOwnImage } from "@/hooks/use-image-drop";
import { SUPPORTED_IMAGE_TYPES } from "@/lib/editor/load-image";
import { sameValue } from "@/lib/editor/history";
import type { EditorSettings } from "@/lib/editor/settings";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

/** The file input behind Replace, which Cmd/Ctrl+O opens too. */
export const REPLACE_INPUT_ID = "image-replace";

/**
 * Replace, Reset and Discard, once there is an image to act on. Replace
 * opens another image with the same settings; Reset acts at once and offers
 * Undo; Discard asks first (undo can't bring an image back).
 */
export function ControlPanelActions({
  onStatusChange,
}: {
  onStatusChange?: (message: string) => void;
}) {
  const { status, settings, committed } = useEditorState();
  const { discard, reset, undo } = useEditorActions();
  const { resetView, setCompare, setSplit } = useCanvasContext();
  const toast = useToast();
  const openOwn = useOpenOwnImage();
  // The Reset toast's Undo stands for that reset only: the toast goes once
  // the settings move on (another change, an undo, the image discarded).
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

  const resetCanvas = () => {
    resetView();
    setCompare("result");
    setSplit(0.5);
  };

  if (status === "empty") return null;

  return (
    <footer className="border-line bg-ink-raised sticky bottom-0 flex gap-2 border-t p-3 lg:static">
      <Button
        variant="outline"
        className="flex-1"
        onClick={() => document.getElementById(REPLACE_INPUT_ID)?.click()}
      >
        Replace
      </Button>
      <input
        id={REPLACE_INPUT_ID}
        type="file"
        accept={SUPPORTED_IMAGE_TYPES.join(",")}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void openOwn(file, "upload");
        }}
      />
      <Button
        variant="outline"
        className="flex-1"
        onClick={() => {
          // The custom palette is kept, like a document.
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
        Reset
      </Button>
      <ConfirmButton
        label="Discard"
        variant="destructive"
        title="Discard image?"
        description="The image, all adjustments and the processed result will be removed. This action cannot be undone."
        onConfirm={() => {
          discard();
          resetCanvas();
        }}
      />
    </footer>
  );
}

function ConfirmButton({
  label,
  variant,
  title,
  description,
  onConfirm,
}: {
  label: string;
  variant: "destructive";
  title: string;
  description: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          className={cn("text-danger hover:text-danger flex-1")}
        >
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} variant={variant}>
            {label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
