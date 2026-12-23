"use client";

import { useId, useMemo, useRef, useState, type RefObject } from "react";
import { Plus, X } from "lucide-react";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useSavedPresets } from "@/hooks/use-saved-presets";
import { useEditorTexts } from "@/i18n/texts";
import { sameValue } from "@/lib/editor/history";
import {
  MAX_PRESET_NAME,
  MAX_SAVED_PRESETS,
  PANEL_PRESETS,
  presetCode,
  presetResolution,
  presetSettings,
  savedPresetSettings,
  type SavedPreset,
} from "@/lib/editor/presets";
import type { EditorSettings } from "@/lib/editor/settings";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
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
  /** The settings it gives from the current ones; null if unreadable. */
  apply: (current: EditorSettings) => EditorSettings | null;
  /** For analytics: the curated look's id, or "saved". */
  kind: string;
};

/**
 * The looks as pills, all alike: the panel's own, then the visitor's, which
 * the Save look menu keeps and deletes. One click applies one, as one step
 * that undo takes back; the look the settings match is marked.
 */
export function LooksStrip({ onStatusChange }: StatusProps) {
  const { status, committed, source } = useEditorState();
  const { commit } = useEditorActions();
  const { presets: saved } = useSavedPresets();
  const toast = useToast();
  const { looks: t } = useEditorTexts();
  const descriptionId = useId();

  const looks = useMemo<Look[]>(() => {
    const size = source && source.pixels;
    return [
      ...PANEL_PRESETS.map((preset) => ({
        id: preset.id,
        ...t.panel[preset.id],
        apply: (current: EditorSettings) =>
          presetSettings(preset, current, size),
        kind: preset.id,
      })),
      ...saved.map((preset) => ({
        id: preset.id,
        name: preset.name,
        description: t.here,
        apply: (current: EditorSettings) =>
          savedPresetSettings(preset, current, size),
        kind: "saved",
      })),
    ];
  }, [saved, source, t]);

  return (
    <ul className="flex flex-wrap gap-2">
      {looks.map((look, index) => {
        const next = look.apply(committed);
        const current = next !== null && sameValue(next, committed);
        return (
          <li key={look.id} className="min-w-0">
            <Chip
              pressed={current}
              disabled={status === "empty"}
              aria-describedby={`${descriptionId}-${index}`}
              onClick={() => {
                if (!look.apply(committed)) {
                  toast({ message: t.unreadable(look.name) });
                  return;
                }
                commit((settings) => look.apply(settings) ?? settings);
                track("preset_applied", { preset: look.kind });
                onStatusChange?.(t.applied(look.name));
              }}
              // Two of the longest names still share a row of the panel.
              className={cn(
                "max-w-39",
                !current && "text-fg-muted enabled:hover:text-fg",
              )}
            >
              <span className="truncate">{look.name}</span>
            </Chip>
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
 * browser, shown with the others) and deletes the saved ones, with Undo in
 * the toast.
 */
export function PresetsMenu() {
  const { status } = useEditorState();
  const { looks: t } = useEditorTexts();
  // Kept while the menu is closed: the toast outlives it.
  const closeUndoRef = useRef<() => void>(undefined);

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
          {t.save}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label={t.save}
        collisionPadding={16}
        className="flex max-h-(--radix-popover-content-available-height) w-80 flex-col gap-3 overflow-y-auto"
      >
        <SaveLookForm closeUndoRef={closeUndoRef} />
      </PopoverContent>
    </Popover>
  );
}

/** Rendered only while the menu is open. */
function SaveLookForm({
  closeUndoRef,
}: {
  /** Closes the toast that offers the last look deleted back. */
  closeUndoRef: RefObject<(() => void) | undefined>;
}) {
  const { settings, source } = useEditorState();
  const { presets: saved, save, remove, restore } = useSavedPresets();
  const toast = useToast();
  const { bar, looks: t } = useEditorTexts();
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const nameId = useId();
  const nameField = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const deleteLook = (preset: SavedPreset, position: number) => {
    remove(preset.id);
    closeUndoRef.current = toast({
      message: t.deleted(preset.name),
      action: { label: bar.undo, onClick: () => restore(preset, position) },
    });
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
            const resolution = presetResolution(
              settings,
              source && source.pixels,
            );
            const outcome = save(trimmed, presetCode(settings), resolution);
            if (outcome === "saved") {
              // In the last place, there is none left to undo into.
              if (saved.length + 1 >= MAX_SAVED_PRESETS)
                closeUndoRef.current?.();
              setName("");
              setMessage(t.saved(trimmed));
            } else {
              setMessage(outcome === "full" ? t.full : t.refused);
            }
          }}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <label htmlFor={nameId} className="text-label text-fg-muted">
              {t.name}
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
            {t.saveName}
          </Button>
        </form>
        {/* Always rendered, so screen readers track it before a message. */}
        <p role="status" className="text-hint text-fg-muted">
          {message}
        </p>
      </div>

      <div className="border-line flex flex-col gap-1 border-t pt-3">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-section text-fg">{t.allHere}</p>
          <span className="text-readout text-fg-muted">
            {t.of(saved.length)}
          </span>
        </div>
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
                  aria-label={t.delete(preset.name)}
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
          <p className="text-hint text-fg-muted">{t.none}</p>
        )}
      </div>
    </>
  );
}
