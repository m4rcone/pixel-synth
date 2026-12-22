import type { FocusEvent } from "react";
import { useEditorActions } from "@/contexts/editor-context";
import type { SettingsUpdate } from "@/contexts/editor-reducer";

/**
 * For a list of the panel (a `Select`) whose options show on the image as
 * the pointer or the arrows reach them, before one is chosen: what to give
 * the list, its content and each option. Off the options, and once the list
 * closes with none chosen, the image is as it was.
 */
export function useOptionPreview() {
  const { tryOut } = useEditorActions();
  return {
    list: {
      onOpenChange: (open: boolean) => {
        if (!open) tryOut(null);
      },
    },
    content: {
      // The list takes the focus itself as the pointer leaves an option.
      onFocus: (event: FocusEvent) => {
        if (event.target === event.currentTarget) tryOut({});
      },
    },
    option: (update: SettingsUpdate) => ({ onFocus: () => tryOut(update) }),
  };
}
