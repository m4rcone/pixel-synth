"use client";

import { useEffect, useState } from "react";

/** How long a message that can wait holds before it is said, in ms. */
const SETTLED_MS = 700;

/**
 * What a live region says, and a key that changes with each message, so a
 * message repeated ("Undone." twice, or "Rendered image is ready." after
 * every render) is spoken again. `version` changes for every message the
 * user caused. One that isn't `immediate` is said once it has held for
 * {@link SETTLED_MS}, so a run of quick changes (arrow keys on a slider, a
 * drag) is announced once, not once per change; anything else at once.
 */
export function useLiveText(text: string, immediate: boolean, version = 0) {
  const [live, setLive] = useState({ text, key: 0 });
  const message = `${version} ${text}`;
  const [seen, setSeen] = useState(message);
  // A message waiting for the changes to settle.
  const [waiting, setWaiting] = useState(false);
  if (seen !== message) {
    setSeen(message);
    setWaiting(!immediate);
    if (immediate) setLive({ text, key: live.key + 1 });
  }
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => {
      setWaiting(false);
      setLive((current) => ({ text, key: current.key + 1 }));
    }, SETTLED_MS);
    return () => clearTimeout(timer);
  }, [waiting, message, text]);
  return live;
}
