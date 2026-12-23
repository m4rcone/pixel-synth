"use client";

import { useCallback, useState } from "react";
import { useEditorActions } from "@/contexts/editor-context";
import { useEditorTexts } from "@/i18n/texts";
import { loadErrorMessage } from "@/lib/editor/load-image";
import { ANIMATED_SAMPLE, SAMPLE_IMAGE } from "@/lib/samples";
import { track } from "@/lib/track";

export type SampleKind = "still" | "animated";

const SAMPLES = { still: SAMPLE_IMAGE, animated: ANIMATED_SAMPLE };

/**
 * Loads a bundled sample through the same path as an upload. Shared by the
 * empty editor's animated sample and the `?sample=1` and `?sample=animated`
 * links.
 */
export function useLoadSample() {
  const { openImage, setError } = useEditorActions();
  const { problems } = useEditorTexts();
  const [loading, setLoading] = useState<SampleKind | null>(null);

  const loadSample = useCallback(
    async (kind: SampleKind = "still") => {
      const sample = SAMPLES[kind];
      setLoading(kind);
      try {
        // Fetched inside the request, so an upload meanwhile wins.
        const image = await openImage(async () => {
          const response = await fetch(sample.src);
          if (!response.ok) {
            throw new Error(`Sample request failed: ${response.status}`);
          }
          const blob = await response.blob();
          return new File([blob], sample.name, {
            type: blob.type || sample.type,
          });
        }, "sample");
        if (image) {
          track("image_loaded", {
            source: kind === "animated" ? "sample_animated" : "sample",
            animated: !!image.animation,
          });
        }
      } catch (error) {
        setError(loadErrorMessage(error, problems, problems.sample));
      } finally {
        setLoading(null);
      }
    },
    [openImage, setError, problems],
  );

  return { loadSample, loading };
}
