"use client";

import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { isAlgorithmId } from "@/lib/algorithms";
import { pixelArtSettings } from "@/lib/editor/pixel-art";
import type { EditorSettings } from "@/lib/editor/settings";
import { decodeSettings, SHARE_PARAM } from "@/lib/editor/share";
import { defaultMatch, isPaletteId, resolvePaletteId } from "@/lib/palettes";
import { getWork } from "@/lib/works";
import { useLoadSample } from "@/hooks/use-load-sample";
import { useLoadWork } from "@/hooks/use-load-work";
import { usePixelArtPreset } from "@/hooks/use-pixel-art-preset";

/**
 * Applies deep links from the catalog and the palette page:
 * `/editor?algorithm=<slug>` and `/editor?palette=<id>` (either or both)
 * re-render straight away when an image is already loaded.
 * `/editor?preset=pixel-art` needs the image's size: it applies the whole
 * preset to the loaded image, or to the next one (upload, paste or sample).
 * `/editor?sample=1` loads the sample image once when the editor is empty,
 * so `?sample=1&preset=pixel-art` opens straight on the pixelated sample;
 * `?sample=animated` loads the animated sample instead.
 * `/editor?s=<code>` (from "Share settings") applies every shared setting.
 * `/editor?work=<slug>` (a gallery work's "Open in editor") opens the work
 * with its recipe, in place of any image already open, then leaves the
 * address: going back to it must not open the work over later edits.
 */
export function SettingsFromUrl() {
  const params = useSearchParams();
  const algorithm = params.get("algorithm");
  const paletteParam = params.get("palette");
  const palette = paletteParam && resolvePaletteId(paletteParam);
  const preset = params.get("preset");
  const sampleParam = params.get("sample");
  const sample =
    sampleParam === "1"
      ? "still"
      : sampleParam === "animated"
        ? sampleParam
        : null;
  const shared = params.get(SHARE_PARAM);
  const workSlug = params.get("work");
  const { status, source } = useEditorState();
  const { update, commit, setError, setNextLoadSettings } = useEditorActions();
  const applyPixelArt = usePixelArtPreset();
  const { loadSample } = useLoadSample();
  const { loadWork } = useLoadWork();
  const router = useRouter();
  const sampleRequested = useRef(false);

  // The preset is sized for the image: apply it now, or with the next one in
  // the same step as loading it, so that image renders once.
  useEffect(() => {
    if (preset !== "pixel-art") return;
    if (source) {
      applyPixelArt();
      return;
    }
    setNextLoadSettings({ name: "pixel-art", settings: pixelArtSettings });
    // Leaving the editor (or the link) drops a preset still waiting.
    return () => setNextLoadSettings(null);
    // Only react to a new link, not to the images that follow it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

  useEffect(() => {
    if (!sample || sampleRequested.current || status !== "empty") return;
    sampleRequested.current = true;
    void loadSample(sample);
    // Only on arrival: a later "close image" must not reload the sample.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sample]);

  useEffect(() => {
    if (!workSlug) return;
    const work = getWork(workSlug);
    if (!work) {
      setError("This work isn’t in the gallery. Check the link.");
      return;
    }
    void loadWork(work);
    const rest = new URLSearchParams(params);
    rest.delete("work");
    const query = rest.toString();
    router.replace(query ? `/editor?${query}` : "/editor", { scroll: false });
    // Only react to a new link, not to the images that follow it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workSlug]);

  useEffect(() => {
    if (!shared) return;
    const decoded = decodeSettings(shared);
    if (!decoded) {
      setError(
        "This settings link can’t be read. Check that it was copied whole.",
      );
      return;
    }
    const apply = status === "ready" ? commit : update;
    apply((current) => ({
      ...decoded.settings,
      // Keep the visitor's own custom palette unless the link brings one.
      color: {
        ...decoded.settings.color,
        custom: decoded.custom ?? current.color.custom,
      },
    }));
    // Only react to a new link, not to later status changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shared]);

  useEffect(() => {
    const validAlgorithm = algorithm && isAlgorithmId(algorithm);
    const validPalette = palette && isPaletteId(palette);
    if (!validAlgorithm && !validPalette) return;

    const apply = status === "ready" ? commit : update;
    apply(
      (settings): Partial<EditorSettings> => ({
        ...(validAlgorithm ? { algorithm } : {}),
        ...(validPalette
          ? {
              color: {
                ...settings.color,
                mode: "palette",
                palette,
                match: defaultMatch(palette),
              },
            }
          : {}),
      }),
    );
    // Only react to a new link, not to later status changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [algorithm, palette]);

  return null;
}
