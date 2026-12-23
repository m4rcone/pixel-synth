"use client";

import { useSyncExternalStore } from "react";

const subscribeNever = () => () => {};

/**
 * The command key's label for keyboard hints: "⌘" on Apple devices, "Ctrl+"
 * elsewhere. Null on the server, so hints appear once hydrated.
 */
export function useCommandKey(): string | null {
  return useSyncExternalStore(
    subscribeNever,
    () => (/Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘" : "Ctrl+"),
    () => null,
  );
}
