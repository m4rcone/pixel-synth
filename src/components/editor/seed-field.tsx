"use client";

import { Dices } from "lucide-react";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { MAX_SEED } from "@/lib/editor/settings";
import { Button } from "@/components/ui/button";

/**
 * The seed of the random dither and the noise filter, with a button that
 * draws a new one. `id` keeps the copies in different sections apart.
 */
export function SeedField({ id }: { id: string }) {
  const { status, settings } = useEditorState();
  const { update, commit } = useEditorActions();
  const disabled = status === "empty";
  const apply = status === "ready" ? commit : update;

  return (
    <div className="flex h-8 items-center justify-between gap-2">
      <span id={`${id}-label`} className="text-label text-paper-dim">
        Seed
      </span>
      <div className="flex items-center gap-2">
        <output
          aria-labelledby={`${id}-label`}
          className="text-readout text-paper-dim"
        >
          {settings.seed}
        </output>
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1.5 px-2 text-xs"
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
          Reroll
        </Button>
      </div>
    </div>
  );
}
