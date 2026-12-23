import { useCallback, useEffect, useState } from "react";
import { useEditorActions } from "@/contexts/editor-context";
import { isModalOpen, isTextEntry } from "@/hooks/use-editor-shortcuts";
import { useEditorTexts } from "@/i18n/texts";
import { loadErrorMessage } from "@/lib/editor/load-image";
import { track } from "@/lib/track";

/** Opens the user's own image, reporting a failure on the page. */
export function useOpenOwnImage() {
  const { openImage, setError } = useEditorActions();
  const { problems } = useEditorTexts();
  return useCallback(
    async (file: File, how: "upload" | "paste") => {
      try {
        const image = await openImage(file, "own");
        if (image) {
          track("image_loaded", { source: how, animated: !!image.animation });
        }
      } catch (error) {
        setError(
          loadErrorMessage(
            error,
            problems,
            how === "paste" ? problems.pasted : problems.other,
          ),
        );
      }
    },
    [openImage, setError, problems],
  );
}

/** Whether a drag brings what an image can come from: a file, or a link. */
function bringsImage({ dataTransfer, target }: DragEvent) {
  const types = dataTransfer?.types ?? [];
  if (types.includes("Files")) return true;
  // An image dragged out of a web page. Text fields take links themselves.
  const link = types.includes("text/uri-list") || types.includes("text/html");
  return link && !isTextEntry(target);
}

/**
 * Opens an image file dropped anywhere on the page: let go beside the
 * canvas, it would open in the browser instead, over the editor. True while
 * one is dragged over the page. An image dragged out of a web page comes as
 * a link, not a file; it gets a message. What is dragged from this page (a
 * thumbnail, a link) is left alone, and nothing opens behind a dialog.
 */
export function useImageDrop(): boolean {
  const { setError } = useEditorActions();
  const { problems } = useEditorTexts();
  const open = useOpenOwnImage();
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const whileMounted = { signal: controller.signal };

    // A drag that started here, until it ends. The pointer doesn't move
    // during one: a move is after it, even where the dragged element went,
    // and its dragend with it.
    let own = false;
    const start = () => {
      own = true;
    };
    const end = () => {
      own = false;
    };
    window.addEventListener("dragstart", start, whileMounted);
    window.addEventListener("dragend", end, whileMounted);
    window.addEventListener("pointermove", end, whileMounted);

    /** Whether the page takes the drag; behind a dialog it goes nowhere. */
    const takes = (event: DragEvent) => {
      if (own || !bringsImage(event)) return false;
      event.preventDefault();
      if (!isModalOpen()) return true;
      event.dataTransfer!.dropEffect = "none";
      return false;
    };
    window.addEventListener("dragover", takes, whileMounted);

    // The element entered last: leaving that one is leaving the page (on
    // the way from one to another, the next is entered first).
    let over: EventTarget | null = null;
    const enter = (event: DragEvent) => {
      over = event.target;
      setIsDragging(takes(event));
    };
    const leave = (event: DragEvent) => {
      if (event.target === over) setIsDragging(false);
    };
    window.addEventListener("dragenter", enter, whileMounted);
    window.addEventListener("dragleave", leave, whileMounted);

    const drop = (event: DragEvent) => {
      setIsDragging(false);
      if (!takes(event)) return;
      const file = event.dataTransfer?.files[0];
      if (file) return void open(file, "upload");
      setError(problems.fromPage);
    };
    window.addEventListener("drop", drop, whileMounted);

    return () => controller.abort();
  }, [open, setError, problems]);

  return isDragging;
}
