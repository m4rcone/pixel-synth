import { describe, expect, it } from "vitest";
import {
  hungPicture,
  HUNG_WORKS,
  missingWorks,
  onFloor,
  rowWidth,
  WALL_ROWS,
  WALL_WIDTH,
} from "@/lib/gallery-wall";
import { getWork, workResult, WORKS } from "@/lib/works";

describe("the gallery's wall", () => {
  it("hangs every work once", () => {
    expect(missingWorks()).toEqual([]);
    expect(new Set(HUNG_WORKS).size).toBe(HUNG_WORKS.length);
    expect(HUNG_WORKS).toHaveLength(WORKS.length);
  });

  it("fits every row in its width", () => {
    for (const row of WALL_ROWS) {
      expect(rowWidth(row), row.join(", ")).toBeLessThanOrEqual(WALL_WIDTH);
    }
  });

  it("shows each work at a whole scale of its own pixels", () => {
    for (const work of WORKS) {
      const { width, height } = workResult(work);
      const hung = hungPicture(work);
      expect(Number.isInteger(hung.width / width), work.slug).toBe(true);
      expect(hung.height / height, work.slug).toBe(hung.width / width);
    }
  });
});

describe("a strip", () => {
  it("starts with its tallest work, and keeps the others' order", () => {
    const works = ["the-great-wave", "marble", "safe-harbor"].map(
      (slug) => getWork(slug)!,
    );
    const heights = works.map((work) => hungPicture(work).height);
    const strip = onFloor(works);
    expect(hungPicture(strip[0]).height).toBe(Math.max(...heights));
    expect(strip.slice(1)).toEqual(works.filter((work) => work !== strip[0]));
    expect(onFloor([])).toEqual([]);
  });
});
