"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import type { NextLoadSettings } from "@/contexts/editor-reducer";
import { isAlgorithmId } from "@/lib/algorithms";
import { pixelArtSettings } from "@/lib/editor/pixel-art";
import { PRESETS, presetSettings } from "@/lib/editor/presets";
import type { EditorSettings } from "@/lib/editor/settings";
import { decodeSettings, SHARE_PARAM } from "@/lib/editor/share";
import { defaultMatch, isPaletteId, resolvePaletteId } from "@/lib/palettes";
import { track } from "@/lib/track";
import { getWork } from "@/lib/works";
import { useLoadSample } from "@/hooks/use-load-sample";
import { useLoadWork } from "@/hooks/use-load-work";

/**
 * The settings a `?preset=` link gives an image: a curated look, from the
 * defaults like the panel's looks, or the pixel art preset over the current
 * settings, so it combines with the link's others.
 */
function linkedPreset(id: string | null): NextLoadSettings | null {
  if (id === "pixel-art") return { name: id, settings: pixelArtSettings };
  const look = PRESETS.find((preset) => preset.id === id);
  return look
    ? {
        name: look.id,
        settings: (settings, size) => presetSettings(look, settings, size),
      }
    : null;
}

/** Where a history entry keeps which page load applied its link. */
const APPLIED = "pixelsynthLink";

/**
 * Whether this page load already applied the link of the history entry shown
 * (the visitor went on and came back to it), marking it as applied. A reload
 * starts over, so the link counts again there.
 */
function appliedBefore(): boolean {
  const { state } = window.history;
  if (state?.[APPLIED] === performance.timeOrigin) return true;
  window.history.replaceState(
    { ...state, [APPLIED]: performance.timeOrigin },
    "",
  );
  return false;
}

/**
 * Applies deep links from the catalog and the palette page:
 * `/editor?algorithm=<slug>` and `/editor?palette=<id>` (either or both)
 * re-render straight away when an image is already loaded.
 * `/editor?preset=<look>` (a curated look's id, or `pixel-art`) needs the
 * image's size: it applies the look to the loaded image, or to the next one
 * (upload, paste, sample or work).
 * `/editor?sample=1` loads the sample image once when the editor is empty,
 * so `?sample=1&preset=pixel-art` opens straight on the pixelated sample;
 * `?sample=animated` loads the animated sample instead.
 * `/editor?s=<code>` (from "Share settings") applies every shared setting.
 * `/editor?work=<slug>` (a gallery work's "Open in editor") opens the work
 * with its recipe, in place of any image already open, then leaves the
 * address: going back to it must not open the work over later edits. With
 * settings of its own in the link (the landing's instrument), the work
 * opens with those instead.
 *
 * A link applies once: going back to its address (the browser's Back) keeps
 * the image and the settings as the visitor left them.
 */
export function SettingsFromUrl() {
  const params = useSearchParams();
  const algorithmParam = params.get("algorithm");
  const algorithm =
    algorithmParam && isAlgorithmId(algorithmParam) ? algorithmParam : null;
  const paletteParam = params.get("palette");
  const resolvedPalette = paletteParam && resolvePaletteId(paletteParam);
  const palette =
    resolvedPalette && isPaletteId(resolvedPalette) ? resolvedPalette : null;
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
  const { loadSample } = useLoadSample();
  const { loadWork } = useLoadWork();
  const router = useRouter();
  const sampleRequested = useRef(false);

  // Known before the effects below, which run in this order. The link is
  // looked up once: in development React runs every effect twice, and the
  // second run would find the first one's mark.
  const query = params.toString();
  const link = useRef<{ query: string; again: boolean } | null>(null);
  useLayoutEffect(() => {
    if (!query || link.current?.query === query) return;
    link.current = { query, again: appliedBefore() };
  }, [query]);

  // A look is sized for the image: apply it now, or with the next one in
  // the same step as loading it, so that image renders once.
  useEffect(() => {
    const look = linkedPreset(preset);
    if (!look || link.current?.again) return;
    if (source) {
      const size = { width: source.pixels.width, height: source.pixels.height };
      commit((settings) => look.settings(settings, size));
      track("preset_applied", { preset: look.name });
      return;
    }
    setNextLoadSettings(look);
    // Leaving the editor (or the link) drops a look still waiting.
    return () => setNextLoadSettings(null);
    // Only react to a new link, not to the images that follow it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

  useEffect(() => {
    if (!sample || sampleRequested.current || status !== "empty") return;
    if (link.current?.again) return;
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
    // The link's own settings win over the work's recipe.
    const linked = !!(algorithm || palette || shared || linkedPreset(preset));
    void loadWork(work, { recipe: !linked });
    const rest = new URLSearchParams(params);
    rest.delete("work");
    const query = rest.toString();
    router.replace(query ? `/editor?${query}` : "/editor", { scroll: false });
    // Only react to a new link, not to the images that follow it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workSlug]);

  // Layout effects for the settings a link brings, so they apply at once:
  // this component mounts after hydration, and an update from one of its
  // passive effects can be applied after the load of the image the same
  // link opens (`?work=`), whose first render would then miss it.
  useLayoutEffect(() => {
    if (!shared || link.current?.again) return;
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

  useLayoutEffect(() => {
    if ((!algorithm && !palette) || link.current?.again) return;

    const apply = status === "ready" ? commit : update;
    apply(
      (settings): Partial<EditorSettings> => ({
        ...(algorithm ? { algorithm } : {}),
        ...(palette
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
