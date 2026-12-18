/**
 * Undo and redo over committed values (the editor's settings). A commit
 * records the value it replaced; a control being dragged records nothing
 * until it settles, so one drag is one step.
 */
export type History<T> = { past: readonly T[]; future: readonly T[] };

/** Steps kept; the oldest drop off first. */
export const HISTORY_LIMIT = 100;

export const EMPTY_HISTORY: History<never> = { past: [], future: [] };

/** `previous` gave way to a new value: it becomes the next step back. */
export function pushHistory<T>(history: History<T>, previous: T): History<T> {
  return {
    past: [...history.past, previous].slice(-HISTORY_LIMIT),
    future: [],
  };
}

/** One step back from `present`, or null with nothing to undo. */
export function undoHistory<T>(
  history: History<T>,
  present: T,
): { history: History<T>; value: T } | null {
  if (!history.past.length) return null;
  return {
    value: history.past[history.past.length - 1],
    history: {
      past: history.past.slice(0, -1),
      future: [present, ...history.future],
    },
  };
}

/** One step forward from `present`, or null with nothing to redo. */
export function redoHistory<T>(
  history: History<T>,
  present: T,
): { history: History<T>; value: T } | null {
  if (!history.future.length) return null;
  return {
    value: history.future[0],
    history: {
      past: [...history.past, present].slice(-HISTORY_LIMIT),
      future: history.future.slice(1),
    },
  };
}

/**
 * Whether two JSON-like values (plain objects, arrays, strings, numbers,
 * booleans, null) are equal, whatever the order of their keys.
 */
export function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every(
    (key) =>
      Object.hasOwn(b, key) &&
      sameValue(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
      ),
  );
}
