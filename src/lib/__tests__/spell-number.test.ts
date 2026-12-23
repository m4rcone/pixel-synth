import { expect, it } from "vitest";
import { spellNumber, spellNumberCapital } from "@/lib/spell-number";

it("spells counts in words", () => {
  expect([0, 1, 13, 20, 23, 99, 100].map(spellNumber)).toEqual([
    "zero",
    "one",
    "thirteen",
    "twenty",
    "twenty-three",
    "ninety-nine",
    "100",
  ]);
  expect(spellNumberCapital(16)).toBe("Sixteen");
});
