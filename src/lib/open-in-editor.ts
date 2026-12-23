/**
 * Hands an image of the visitor's own to the editor from another page: goes
 * there, waits for its file input and fills it in, as choosing the file
 * there would. The file never leaves the tab.
 */

/** The editor's file input: an empty editor's, or the one behind Replace. */
const INPUT = "#image-upload, #image-replace";

/** Long enough for the editor's script on a very slow connection. */
const PATIENCE = 60_000;

function whenPresent(selector: string): Promise<HTMLInputElement | null> {
  return new Promise((resolve) => {
    const find = () => document.querySelector<HTMLInputElement>(selector);
    const now = find();
    if (now) return resolve(now);
    const observer = new MutationObserver(() => {
      const input = find();
      if (input) finish(input);
    });
    const timer = setTimeout(() => finish(null), PATIENCE);
    const finish = (input: HTMLInputElement | null) => {
      observer.disconnect();
      clearTimeout(timer);
      resolve(input);
    };
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

/** `navigate` goes to the editor, with or without settings in its address. */
export async function openInEditor(file: File, navigate: () => void) {
  navigate();
  const input = await whenPresent(INPUT);
  if (!input) return;
  const transfer = new DataTransfer();
  transfer.items.add(file);
  input.files = transfer.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
}
