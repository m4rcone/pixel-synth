"use client";

import { useRef, useState } from "react";
import { Dices } from "lucide-react";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useEditorTexts } from "@/i18n/texts";
import { typedValue, WHOLE } from "@/lib/editor/readouts";
import { MAX_SEED } from "@/lib/editor/settings";
import { Button } from "@/components/ui/button";
import { TypedValue, type Draft } from "./typed-value";

/**
 * The seed of the random dither and the noise filter: typed to have a grain
 * again, or drawn anew with the button. `id` keeps the copies in different
 * sections apart.
 */
export function SeedField({ id }: { id: string }) {
  const { status, settings } = useEditorState();
  const { update, commit } = useEditorActions();
  const { controls } = useEditorTexts();
  const disabled = status === "empty";
  const apply = status === "ready" ? commit : update;
  const [draft, setDraft] = useState<Draft | null>(null);
  const reroll = useRef<HTMLButtonElement>(null);

  return (
    <div className="flex h-8 items-center justify-between gap-2">
      <span id={`${id}-label`} className="text-label text-fg-muted">
        {controls.seed}
      </span>
      <div className="flex items-center gap-2">
        <output
          aria-labelledby={`${id}-label`}
          className="text-readout text-fg-muted"
        >
          {disabled ? (
            settings.seed
          ) : (
            <TypedValue
              shown={String(settings.seed)}
              draft={draft}
              onDraft={setDraft}
              onType={(text) => {
                const seed = typedValue(text, WHOLE, { min: 0, max: MAX_SEED });
                if (seed !== null && seed !== settings.seed) apply({ seed });
              }}
              onDone={() => reroll.current?.focus()}
              labelledBy={`${id}-label`}
            />
          )}
        </output>
        <Button
          ref={reroll}
          variant="quiet"
          size="sm"
          className="h-7 gap-1.5 px-2.5 text-xs"
          disabled={disabled}
          onClick={() => {
            let seed = settings.seed;
            while (seed === settings.seed) {
              seed = Math.floor(Math.random() * (MAX_SEED + 1));
            }
            apply({ seed });
          }}
        >
          <Dices className="size-3.5" aria-hidden="true" />
          {controls.reroll}
        </Button>
      </div>
    </div>
  );
}
