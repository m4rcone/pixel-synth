"use client";

import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { useEditorState } from "@/contexts/editor-context";
import { useEditorTexts } from "@/i18n/texts";
import { cn } from "@/lib/utils";
import { CONTROL_PANEL_ID } from "./control-panel";
import { HelpPopover } from "./help-popover";
import { HistoryButtons, iconButton } from "./history-buttons";
import { ImageMenu } from "./image-menu";
import { ResetButton } from "./reset-button";
import { SaveButton } from "./save-button";
import { ShareSettings } from "./share-settings";

/** The control panel's toggle, where focus goes when the panel does. */
export const PANEL_TOGGLE_ID = "control-panel-toggle";

/**
 * The editor's part of the top bar: the image's file pill (its name, its
 * size as opened and as processed, and its menu), history and Reset,
 * sharing, help and Export, then from lg the toggle that hides the control
 * panel. All of it fits a phone 320 px wide.
 */
export function EditorBar({
  onStatusChange,
  panelHidden,
  onTogglePanel,
}: {
  onStatusChange?: (message: string) => void;
  panelHidden: boolean;
  onTogglePanel: () => void;
}) {
  const { status } = useEditorState();
  const { bar } = useEditorTexts();
  const PanelIcon = panelHidden ? PanelRightOpen : PanelRightClose;
  return (
    <>
      <ImageMenu />
      <HistoryButtons onStatusChange={onStatusChange} />
      <ResetButton onStatusChange={onStatusChange} />
      <span
        aria-hidden="true"
        className="bg-line mx-1 h-5 w-px max-sm:hidden"
      />
      <ShareSettings />
      <HelpPopover />
      <SaveButton />
      {/* Below lg the panel sits under the image, in tabs, and stays; with
          no image there is none to show. */}
      <span
        aria-hidden="true"
        className="bg-line mx-1 h-5 w-px max-lg:hidden"
      />
      <button
        id={PANEL_TOGGLE_ID}
        type="button"
        aria-label={bar.panel}
        aria-expanded={!panelHidden}
        aria-controls={CONTROL_PANEL_ID}
        aria-keyshortcuts={"Meta+\\ Control+\\"}
        disabled={status === "empty"}
        onClick={onTogglePanel}
        className={cn(iconButton, "max-lg:hidden")}
      >
        <PanelIcon className="size-4.5" aria-hidden="true" />
      </button>
    </>
  );
}
