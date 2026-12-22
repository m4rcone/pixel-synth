"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Bookmark, Plus, X } from "lucide-react";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useSavedPresets } from "@/hooks/use-saved-presets";
import { sameValue } from "@/lib/editor/history";
import {
  MAX_PRESET_NAME,
  MAX_SAVED_PRESETS,
  presetCode,
  presetResolution,
  PRESETS,
  presetSettings,
  savedPresetSettings,
  type SavedPreset,
} from "@/lib/editor/presets";
import type { EditorSettings } from "@/lib/editor/settings";
import { lookThumbnail } from "@/lib/samples";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { focusRing } from "@/components/ui/link-styles";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useToast } from "@/components/ui/toast";

type StatusProps = {
  onStatusChange?: (message: string) => void;
};

type Look = {
  id: string;
  name: string;
  /** Read by screen readers after the name. */
  description: string;
  /** The sample in this look; the visitor's own looks have none. */
  thumbnail: string | null;
  /** The settings it gives from the current ones; null if unreadable. */
  apply: (current: EditorSettings) => EditorSettings | null;
  /** For analytics: the curated look's id, or "saved". */
  kind: string;
  /** A look of the visitor's own, which they can delete. */
  saved?: SavedPreset;
};

/** Deletes a look of the visitor's own, with Undo in the toast. */
function useDeleteLook() {
  const { presets, remove, restore } = useSavedPresets();
  const toast = useToast();

  return (preset: SavedPreset) => {
    const index = presets.indexOf(preset);
    remove(preset.id);
    toast({
      message: `${preset.name} deleted.`,
      action: { label: "Undo", onClick: () => restore(preset, index) },
    });
  };
}

/**
 * The looks as a grid of thumbnails: the curated ones (the sample in each
 * look), then the visitor's own, each with a delete button (Undo in the
 * toast). One click applies one, as one step that undo takes back; the look
 * the settings match is marked.
 */
export function LooksStrip({ onStatusChange }: StatusProps) {
  const { status, committed, source } = useEditorState();
  const { commit } = useEditorActions();
  const { presets: saved } = useSavedPresets();
  const deletePreset = useDeleteLook();
  const toast = useToast();
  const descriptionId = useId();
  const list = useRef<HTMLUListElement>(null);

  const deleteLook = (preset: SavedPreset, position: number) => {
    deletePreset(preset);
    // Focus stays in the grid: on the look that took its place, or the one
    // before when it was the last.
    requestAnimationFrame(() => {
      const looks = list.current?.querySelectorAll<HTMLButtonElement>(
        "button[aria-pressed]",
      );
      if (looks?.length) looks[Math.min(position, looks.length - 1)].focus();
    });
  };

  const looks = useMemo<Look[]>(() => {
    const size = source && {
      width: source.pixels.width,
      height: source.pixels.height,
    };
    return [
      ...PRESETS.map((preset) => ({
        id: preset.id,
        name: preset.name,
        description: preset.description,
        thumbnail: lookThumbnail(preset.id),
        apply: (current: EditorSettings) =>
          presetSettings(preset, current, size),
        kind: preset.id,
      })),
      ...saved.map((preset) => ({
        id: preset.id,
        name: preset.name,
        description: "Saved in this browser",
        thumbnail: null,
        apply: (current: EditorSettings) =>
          savedPresetSettings(preset, current, size),
        kind: "saved",
        saved: preset,
      })),
    ];
  }, [saved, source]);

  return (
    <ul
      ref={list}
      className="grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-4"
    >
      {looks.map((look, index) => {
        const next = look.apply(committed);
        const current = next !== null && sameValue(next, committed);
        return (
          <li key={look.id} className="relative min-w-0">
            <button
              type="button"
              disabled={status === "empty"}
              aria-pressed={current}
              aria-describedby={`${descriptionId}-${index}`}
              onClick={() => {
                if (!look.apply(committed)) {
                  toast({ message: `${look.name} can’t be read any more.` });
                  return;
                }
                commit((settings) => look.apply(settings) ?? settings);
                track("preset_applied", { preset: look.kind });
                onStatusChange?.(`${look.name} applied.`);
              }}
              className={cn(
                "group flex w-full flex-col gap-1.5 rounded-xs text-left disabled:opacity-40",
                focusRing,
              )}
            >
              {look.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={look.thumbnail}
                  alt=""
                  width={72}
                  height={48}
                  className={cn(
                    "bg-well aspect-3/2 h-auto w-full object-cover",
                    current
                      ? "ring-fg ring-offset-surface ring-2 ring-offset-2"
                      : "group-hover:ring-line-strong group-hover:ring-1",
                  )}
                />
              ) : (
                <span
                  className={cn(
                    "bg-well text-fg-muted grid aspect-3/2 w-full place-items-center",
                    current
                      ? "ring-fg ring-offset-surface ring-2 ring-offset-2"
                      : "ring-line group-hover:ring-line-strong ring-1",
                  )}
                >
                  <Bookmark className="size-4" aria-hidden="true" />
                </span>
              )}
              <span
                className={cn(
                  "text-hint w-full truncate",
                  current ? "text-fg" : "text-fg-muted group-hover:text-fg",
                )}
              >
                {look.name}
              </span>
            </button>
            {look.saved && (
              <button
                type="button"
                disabled={status === "empty"}
                aria-label={`Delete ${look.name}`}
                onClick={() => look.saved && deleteLook(look.saved, index)}
                className={cn(
                  "bg-surface border-line text-fg-muted hover:text-fg absolute top-1 right-1 grid size-6 place-items-center rounded-full border transition-colors disabled:opacity-40",
                  focusRing,
                )}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
            <span id={`${descriptionId}-${index}`} className="sr-only">
              {look.description}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Saves the current settings as a look of the visitor's own (kept in this
 * browser, shown with the others) and deletes the saved ones.
 */
export function PresetsMenu() {
  const { status } = useEditorState();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          disabled={status === "empty"}
          className="-mr-2 px-2"
        >
          <Plus aria-hidden="true" />
          Save look
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Save look"
        collisionPadding={16}
        className="flex max-h-(--radix-popover-content-available-height) w-80 flex-col gap-3 overflow-y-auto"
      >
        <SaveLookForm />
      </PopoverContent>
    </Popover>
  );
}

/** Rendered only while the menu is open. */
function SaveLookForm() {
  const { settings, source } = useEditorState();
  const { presets: saved, save } = useSavedPresets();
  const deletePreset = useDeleteLook();
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const nameId = useId();
  const nameField = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const deleteLook = (preset: SavedPreset, position: number) => {
    deletePreset(preset);
    // The toast says so.
    setMessage("");
    // Focus stays in the menu: on the button that took this one's place, or
    // on the name when no look is left.
    requestAnimationFrame(() => {
      const buttons = list.current?.querySelectorAll("button");
      const next = buttons?.[Math.min(position, buttons.length - 1)];
      (next ?? nameField.current)?.focus();
    });
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const trimmed = name.trim();
            if (!trimmed) return;
            const size = source && {
              width: source.pixels.width,
              height: source.pixels.height,
            };
            const resolution = presetResolution(settings, size);
            const outcome = save(trimmed, presetCode(settings), resolution);
            if (outcome === "saved") {
              setName("");
              setMessage(`${trimmed} saved.`);
            } else {
              setMessage(
                outcome === "full"
                  ? `${MAX_SAVED_PRESETS} looks is the most this browser keeps. Delete one to save another.`
                  : "This browser won’t store looks right now.",
              );
            }
          }}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <label htmlFor={nameId} className="text-label text-fg-muted">
              Look name
            </label>
            <input
              ref={nameField}
              id={nameId}
              value={name}
              maxLength={MAX_PRESET_NAME}
              onChange={(event) => setName(event.target.value)}
              autoComplete="off"
              className="border-input text-ui focus-visible:outline-focus h-9 w-full rounded-full border bg-transparent px-3.5 outline-none focus-visible:outline-2"
            />
          </div>
          <Button type="submit" variant="quiet" disabled={!name.trim()}>
            Save
          </Button>
        </form>
        {/* Always rendered, so screen readers track it before a message. */}
        <p role="status" className="text-hint text-fg-muted">
          {message}
        </p>
      </div>

      <div className="border-line flex flex-col gap-1 border-t pt-3">
        <p className="text-section text-fg">Saved in this browser</p>
        {saved.length > 0 ? (
          <ul ref={list}>
            {saved.map((preset, index) => (
              <li
                key={preset.id}
                className="text-ui flex items-center justify-between gap-2"
              >
                <span className="min-w-0 truncate">{preset.name}</span>
                <button
                  type="button"
                  aria-label={`Delete ${preset.name}`}
                  onClick={() => deleteLook(preset, index)}
                  className={cn(
                    "text-fg-muted hover:text-fg-strong hover:bg-hover grid size-8 shrink-0 place-items-center rounded-full transition-colors",
                    focusRing,
                  )}
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-hint text-fg-muted">
            Looks you save join the others, ready for any image. They stay in
            this browser.
          </p>
        )}
      </div>
    </>
  );
}
