"use client";

import { useId, useState } from "react";
import { ChevronDown, Sparkles, X } from "lucide-react";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useSavedPresets } from "@/hooks/use-saved-presets";
import {
  MAX_PRESET_NAME,
  presetCode,
  PRESETS,
  presetSettings,
  savedPresetSettings,
  type Preset,
} from "@/lib/editor/presets";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { focusRing } from "@/components/ui/link-styles";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const option = cn(
  "hover:bg-hover flex w-full flex-col items-start gap-0.5 rounded-md px-2.5 py-2 text-left transition-colors",
  focusRing,
);

/**
 * Finished looks to start from, and the visitor's own, saved in this
 * browser. Each applies as one step, so undo takes it back.
 */
export function PresetsMenu({
  onStatusChange,
}: {
  onStatusChange?: (message: string) => void;
}) {
  const { status } = useEditorState();
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={status === "empty"}
          className="flex-1 justify-between"
        >
          <span className="flex items-center gap-2">
            <Sparkles aria-hidden="true" />
            Presets
          </span>
          <ChevronDown aria-hidden="true" className="text-fg-muted" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Presets"
        collisionPadding={16}
        className="flex max-h-(--radix-popover-content-available-height) w-80 flex-col overflow-y-auto p-1.5"
      >
        <PresetList
          onApplied={(name) => {
            setOpen(false);
            onStatusChange?.(`${name} applied.`);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

/** Rendered only while the menu is open. */
function PresetList({ onApplied }: { onApplied: (name: string) => void }) {
  const { settings, source } = useEditorState();
  const { commit } = useEditorActions();
  const { presets: saved, save, remove } = useSavedPresets();
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const nameId = useId();
  const size = source && {
    width: source.pixels.width,
    height: source.pixels.height,
  };

  function apply(preset: Preset) {
    commit((current) => presetSettings(preset, current, size));
    track("preset_applied", { preset: preset.id });
    onApplied(preset.name);
  }

  return (
    <>
      <p className="text-section text-fg-muted px-2.5 pt-1.5 pb-1">Looks</p>
      <ul>
        {PRESETS.map((preset) => (
          <li key={preset.id}>
            <button
              type="button"
              className={option}
              onClick={() => apply(preset)}
            >
              <span className="text-ui font-medium">{preset.name}</span>
              <span className="text-hint text-fg-muted">
                {preset.description}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="border-line mt-1.5 border-t pt-1.5">
        <p className="text-section text-fg-muted px-2.5 pt-1.5 pb-1">Yours</p>
        {saved.length > 0 ? (
          <ul>
            {saved.map((preset) => (
              <li key={preset.id} className="flex items-center gap-1">
                <button
                  type="button"
                  className={cn(option, "min-w-0 flex-1")}
                  onClick={() => {
                    const next = savedPresetSettings(preset, settings);
                    if (!next) {
                      setMessage(`${preset.name} can’t be read any more.`);
                      return;
                    }
                    commit(next);
                    track("preset_applied", { preset: "saved" });
                    onApplied(preset.name);
                  }}
                >
                  <span className="text-ui w-full truncate font-medium">
                    {preset.name}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${preset.name}`}
                  onClick={() => {
                    remove(preset.id);
                    setMessage(`${preset.name} deleted.`);
                  }}
                  className={cn(
                    "text-fg-muted hover:text-fg-strong hover:bg-hover grid size-8 shrink-0 place-items-center rounded-md transition-colors",
                    focusRing,
                  )}
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-hint text-fg-muted px-2.5 pb-1">
            Save these settings to use them on any image. They stay in this
            browser.
          </p>
        )}
        <form
          className="flex items-end gap-2 px-2.5 pt-2 pb-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            const trimmed = name.trim();
            if (!trimmed) return;
            if (save(trimmed, presetCode(settings))) {
              setName("");
              setMessage(`${trimmed} saved.`);
            } else {
              setMessage("This browser won’t store presets right now.");
            }
          }}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <label htmlFor={nameId} className="text-label text-fg-muted">
              Preset name
            </label>
            <input
              id={nameId}
              value={name}
              maxLength={MAX_PRESET_NAME}
              onChange={(event) => setName(event.target.value)}
              autoComplete="off"
              className="border-input bg-sheet-raised text-ui focus-visible:outline-focus h-9 w-full rounded-md border px-2.5 outline-none focus-visible:outline-2"
            />
          </div>
          <Button type="submit" variant="outline" disabled={!name.trim()}>
            Save preset
          </Button>
        </form>
        {/* Always rendered, so screen readers track it before a message. */}
        <p role="status" className="text-hint text-fg-muted px-2.5">
          {message}
        </p>
      </div>
    </>
  );
}
