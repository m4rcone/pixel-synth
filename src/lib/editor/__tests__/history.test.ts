import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../settings";
import {
  EMPTY_HISTORY,
  HISTORY_LIMIT,
  pushHistory,
  redoHistory,
  sameValue,
  undoHistory,
  type History,
} from "../history";

describe("history", () => {
  it("undoes and redoes commits in order", () => {
    // Committed 1, then 2, then 3: the past holds what each commit replaced.
    let history: History<number> = EMPTY_HISTORY;
    history = pushHistory(history, 1);
    history = pushHistory(history, 2);
    let present = 3;

    const back = undoHistory(history, present)!;
    expect(back.value).toBe(2);
    history = back.history;
    present = back.value;
    const further = undoHistory(history, present)!;
    expect(further.value).toBe(1);
    history = further.history;
    present = further.value;
    expect(undoHistory(history, present)).toBeNull();

    const forward = redoHistory(history, present)!;
    expect(forward.value).toBe(2);
    expect(redoHistory(forward.history, forward.value)!.value).toBe(3);
  });

  it("drops the steps to redo on a new commit", () => {
    let history = pushHistory(EMPTY_HISTORY as History<number>, 1);
    const back = undoHistory(history, 2)!;
    history = pushHistory(back.history, back.value);
    expect(history.future).toEqual([]);
    expect(redoHistory(history, 5)).toBeNull();
  });

  it(`keeps the last ${HISTORY_LIMIT} steps`, () => {
    let history: History<number> = EMPTY_HISTORY;
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) {
      history = pushHistory(history, i);
    }
    expect(history.past).toHaveLength(HISTORY_LIMIT);
    expect(history.past[0]).toBe(20);
  });
});

describe("sameValue", () => {
  it("compares settings by value, whatever the key order", () => {
    const copy = structuredClone(DEFAULT_SETTINGS);
    expect(sameValue(DEFAULT_SETTINGS, copy)).toBe(true);
    const reordered = Object.fromEntries(
      Object.entries(copy).reverse(),
    ) as typeof copy;
    expect(sameValue(DEFAULT_SETTINGS, reordered)).toBe(true);
    expect(
      sameValue(DEFAULT_SETTINGS, {
        ...copy,
        color: { ...copy.color, custom: [...copy.color.custom, "#123456"] },
      }),
    ).toBe(false);
    expect(sameValue(DEFAULT_SETTINGS, { ...copy, diffusion: 0.5 })).toBe(
      false,
    );
  });

  it("tells arrays, objects and nulls apart", () => {
    expect(sameValue([], {})).toBe(false);
    expect(sameValue({ a: null }, { a: {} })).toBe(false);
    expect(sameValue({ a: 1 }, { b: 1 })).toBe(false);
    expect(sameValue([1, [2]], [1, [2]])).toBe(true);
    expect(sameValue(Number.NaN, Number.NaN)).toBe(true);
  });
});
