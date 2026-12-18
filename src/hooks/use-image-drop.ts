import { type DragEvent, useCallback, useRef, useState } from "react";
import { useEditorActions } from "@/contexts/editor-context";
import { loadErrorMessage } from "@/lib/editor/load-image";
import { track } from "@/lib/track";

/** Opens the user's own image, reporting a failure on the page. */
export function useOpenOwnImage() {
  const { openImage, setError } = useEditorActions();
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
            how === "paste"
              ? "Couldn’t open the pasted image."
              : "Couldn’t open that image.",
          ),
        );
      }
    },
    [openImage, setError],
  );
}

/**
 * Drops of image files onto an element: whether something is dragged over
 * it, and the handlers to spread on it. An image dragged out of a web page
 * arrives as a link, not a file; it gets a message instead.
 */
export function useImageDrop() {
  const { setError } = useEditorActions();
  const open = useOpenOwnImage();
  const depth = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  return {
    isDragging,
    handlers: {
      onDragEnter: (event: DragEvent) => {
        event.preventDefault();
        depth.current += 1;
        setIsDragging(true);
      },
      onDragOver: (event: DragEvent) => event.preventDefault(),
      onDragLeave: (event: DragEvent) => {
        event.preventDefault();
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setIsDragging(false);
      },
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        depth.current = 0;
        setIsDragging(false);
        const { files, types } = event.dataTransfer;
        if (files[0]) return void open(files[0], "upload");
        if (types.includes("text/uri-list") || types.includes("text/html")) {
          setError(
            "Images dragged from a web page can’t be read here. Save the image to your device, then drop the file.",
          );
        }
      },
    },
  };
}
