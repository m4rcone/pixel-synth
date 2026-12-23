"use client";

import { useCallback, useState } from "react";
import { useEditorActions } from "@/contexts/editor-context";
import { useEditorTexts } from "@/i18n/texts";
import { loadErrorMessage } from "@/lib/editor/load-image";
import { track } from "@/lib/track";
import { workOriginal, workSettings, type Work } from "@/lib/works";

const TYPES = { jpg: "image/jpeg", png: "image/png", gif: "image/gif" };

/**
 * Opens a gallery work through the same path as an upload: its original,
 * whole, with its recipe (`recipe: false` keeps the visitor's settings
 * instead). Shared by the empty editor's work cards and
 * `/editor?work=<slug>`.
 */
export function useLoadWork() {
  const { openImage, setError } = useEditorActions();
  const { problems, workTitle } = useEditorTexts();
  const [loading, setLoading] = useState<string | null>(null);

  const loadWork = useCallback(
    async (work: Work, { recipe = true } = {}) => {
      const original = workOriginal(work);
      setLoading(work.slug);
      try {
        // Fetched inside the request, so an upload meanwhile wins.
        const image = await openImage(
          async () => {
            const response = await fetch(original.src);
            if (!response.ok) {
              throw new Error(`Work request failed: ${response.status}`);
            }
            const blob = await response.blob();
            return new File([blob], original.name, {
              type: blob.type || TYPES[original.format],
            });
          },
          "sample",
          {
            whole: true,
            recipe: recipe
              ? {
                  name: work.slug,
                  settings: (settings, size) => ({
                    ...workSettings(work, settings, size),
                    // All of it is the size it opens at: set so, the next
                    // image opens at its own.
                    ...(work.resolution === "full" ? { scale: null } : {}),
                  }),
                }
              : undefined,
          },
        );
        if (image) {
          track("image_loaded", {
            source: "work",
            animated: !!image.animation,
          });
        }
      } catch (error) {
        const failed = problems.work(workTitle(work));
        setError(loadErrorMessage(error, problems, failed));
      } finally {
        setLoading(null);
      }
    },
    [openImage, setError, problems, workTitle],
  );

  return { loadWork, loading };
}
