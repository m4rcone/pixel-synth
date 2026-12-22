"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  MAX_PRESET_NAME,
  MAX_SAVED_PRESETS,
  parseSavedPresets,
  type LookResolution,
  type SavedPreset,
} from "@/lib/editor/presets";

const KEY = "pixelsynth:presets";
const listeners = new Set<() => void>();
let cache: { json: string | null; presets: SavedPreset[] } | null = null;
const NONE: SavedPreset[] = [];

function read(): SavedPreset[] {
  let json: string | null = null;
  try {
    json = window.localStorage.getItem(KEY);
  } catch {
    // Storage blocked (private mode, a policy): no saved presets.
  }
  if (cache?.json !== json) cache = { json, presets: parseSavedPresets(json) };
  return cache.presets;
}

function write(presets: SavedPreset[]): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(presets));
  } catch {
    return false;
  } finally {
    listeners.forEach((listener) => listener());
  }
  return true;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab saved or deleted one.
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** How a save went: `full` with as many looks as are kept already. */
type Saved = "saved" | "full" | "refused";

/**
 * The looks the visitor saved, kept in this browser's storage (never sent
 * anywhere). None makes room for another by itself: `save` says when there
 * is none left, or when the storage refuses (blocked, or out of space).
 */
export function useSavedPresets() {
  const presets = useSyncExternalStore(subscribe, read, () => NONE);

  const save = useCallback(
    (name: string, code: string, resolution?: LookResolution): Saved => {
      const others = read();
      if (others.length >= MAX_SAVED_PRESETS) return "full";
      const preset: SavedPreset = {
        id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim().slice(0, MAX_PRESET_NAME),
        code,
        ...(resolution !== undefined && { resolution }),
      };
      return write([preset, ...others]) ? "saved" : "refused";
    },
    [],
  );

  const remove = useCallback((id: string) => {
    write(read().filter((preset) => preset.id !== id));
  }, []);

  /** Puts a deleted preset back where it was (Undo), beside all others. */
  const restore = useCallback((preset: SavedPreset, index: number) => {
    const presets = read().filter((other) => other.id !== preset.id);
    presets.splice(Math.min(index, presets.length), 0, preset);
    return write(presets);
  }, []);

  return { presets, save, remove, restore };
}
