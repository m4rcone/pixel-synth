import { useEffect, useRef } from "react";

export type EditorShortcuts = {
  undo: () => void;
  redo: () => void;
  /** Opens the save dialog; false when there is nothing to save yet. */
  save: () => boolean;
  /** Opens the file picker. */
  open: () => void;
  /**
   * Space held (true) or released (false): show the original meanwhile.
   * Returns whether it does (there is an image), so Space can still scroll
   * the page otherwise.
   */
  peek: (on: boolean) => boolean;
  /** Hides or shows the control panel. */
  togglePanel: () => void;
};

const TEXT_INPUTS = new Set([
  "email",
  "number",
  "password",
  "search",
  "tel",
  "text",
  "url",
]);

/** A field that takes typing, and so its own undo and spaces. */
export function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target instanceof HTMLTextAreaElement) {
    return true;
  }
  return target instanceof HTMLInputElement && TEXT_INPUTS.has(target.type);
}

const SPACE_ROLES = new Set([
  "button",
  "checkbox",
  "combobox",
  "link",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "radio",
  "switch",
  "tab",
  "treeitem",
]);

/**
 * A modal dialog (Discard image?) is open: the page behind it takes no
 * shortcuts, pastes or drops until it closes.
 */
export function isModalOpen(): boolean {
  return (
    document.querySelector('[role="alertdialog"], [aria-modal="true"]') !== null
  );
}

/** A scroll area with room to scroll: Space scrolls it, as anywhere. */
function scrolls(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const { overflowY } = getComputedStyle(target);
  return (
    /auto|scroll/.test(overflowY) && target.scrollHeight > target.clientHeight
  );
}

/** Elements that Space presses or toggles: Space stays theirs. */
function takesSpace(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (
    target.closest("button, a[href], input, select, textarea, summary") ||
    target.isContentEditable
  ) {
    return true;
  }
  const role = target.getAttribute("role");
  return role !== null && SPACE_ROLES.has(role);
}

/**
 * The editor's keyboard shortcuts, wherever the focus is: Cmd/Ctrl+Z undo,
 * Shift+Cmd/Ctrl+Z or Ctrl+Y redo, Cmd/Ctrl+S save, Cmd/Ctrl+O open an
 * image, Cmd/Ctrl+\ hide or show the control panel, and Space held to see
 * the original. Text fields keep their own
 * undo and spaces, and controls that Space presses keep Space.
 */
export function useEditorShortcuts(shortcuts: EditorShortcuts) {
  const latest = useRef(shortcuts);
  useEffect(() => {
    latest.current = shortcuts;
  });

  useEffect(() => {
    let peeking = false;
    const endPeek = () => {
      if (!peeking) return;
      peeking = false;
      latest.current.peek(false);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || isModalOpen()) {
        return;
      }
      const command = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();

      if (command && !event.altKey) {
        const redoY = key === "y" && event.ctrlKey && !event.metaKey;
        if (key === "z" || redoY) {
          if (isTextEntry(event.target)) return;
          event.preventDefault();
          if (redoY || event.shiftKey) latest.current.redo();
          else latest.current.undo();
        } else if (key === "s" && !event.shiftKey) {
          // Left to the browser only when there is nothing to save.
          if (latest.current.save()) event.preventDefault();
        } else if (key === "o" && !event.shiftKey) {
          event.preventDefault();
          latest.current.open();
        } else if (key === "\\" && !event.shiftKey) {
          event.preventDefault();
          latest.current.togglePanel();
        }
        return;
      }

      if (event.key === " " && !event.altKey) {
        const target = event.target;
        if (isTextEntry(target) || takesSpace(target) || scrolls(target)) {
          return;
        }
        if (!peeking) peeking = latest.current.peek(true);
        // Held, Space would scroll the page.
        if (peeking) event.preventDefault();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      // macOS sends no keyup for a key released while Cmd is down.
      if (event.key === " " || event.key === "Meta") endPeek();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    // A release outside the page never arrives.
    window.addEventListener("blur", endPeek);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", endPeek);
      endPeek();
    };
  }, []);
}
