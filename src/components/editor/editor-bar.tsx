"use client";

import { useEditorState } from "@/contexts/editor-context";
import { processedSize } from "@/lib/editor/settings";
import { HelpPopover } from "./help-popover";
import { HistoryButtons } from "./history-buttons";
import { ImageMenu } from "./image-menu";
import { SaveButton } from "./save-button";
import { ShareSettings } from "./share-settings";

/**
 * The editor's part of the top bar: the image (its name, and its size as
 * opened and as processed), its menu, history, sharing, help and Save.
 */
export function EditorBar({
  onStatusChange,
}: {
  onStatusChange?: (message: string) => void;
}) {
  const { source, settings } = useEditorState();
  const processed = source && processedSize(source.pixels, settings.scale);

  return (
    <>
      {source && processed && (
        <p className="text-ui mr-auto flex min-w-0 items-baseline gap-2 pl-2 max-md:hidden">
          <span className="truncate font-medium">{source.name}</span>
          <span className="text-readout text-fg-muted shrink-0 max-xl:hidden">
            {source.pixels.width} × {source.pixels.height}
            {processed.width !== source.pixels.width &&
              ` → ${processed.width} × ${processed.height}`}
          </span>
        </p>
      )}
      <ImageMenu />
      <span aria-hidden="true" className="bg-line mx-0.5 h-5 w-px" />
      <HistoryButtons onStatusChange={onStatusChange} />
      <ShareSettings />
      <HelpPopover />
      <SaveButton />
    </>
  );
}
