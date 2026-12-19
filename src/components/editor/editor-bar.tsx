"use client";

import { HelpPopover } from "./help-popover";
import { HistoryButtons } from "./history-buttons";
import { ImageMenu } from "./image-menu";
import { SaveButton } from "./save-button";
import { ShareSettings } from "./share-settings";

/**
 * The editor's part of the top bar: the image's file pill (its name, its
 * size as opened and as processed, and its menu), history, sharing, help
 * and Export.
 */
export function EditorBar({
  onStatusChange,
}: {
  onStatusChange?: (message: string) => void;
}) {
  return (
    <>
      <ImageMenu />
      <HistoryButtons onStatusChange={onStatusChange} />
      <span aria-hidden="true" className="bg-line mx-1 h-5 w-px" />
      <ShareSettings />
      <HelpPopover />
      <SaveButton />
    </>
  );
}
