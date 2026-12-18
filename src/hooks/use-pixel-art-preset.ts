"use client";

import { useCallback } from "react";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { pixelArtSettings } from "@/lib/editor/pixel-art";
import { track } from "@/lib/track";

/**
 * Applies the pixel art preset to the loaded image and renders it, for the
 * `?preset=pixel-art` link: over the current settings, so it combines with
 * the link's others. (The Presets menu starts from the defaults instead.)
 */
export function usePixelArtPreset() {
  const { source } = useEditorState();
  const { commit } = useEditorActions();

  return useCallback(() => {
    if (!source) return;
    const size = { width: source.pixels.width, height: source.pixels.height };
    commit((settings) => pixelArtSettings(settings, size));
    track("preset_applied", { preset: "pixel-art" });
  }, [source, commit]);
}
