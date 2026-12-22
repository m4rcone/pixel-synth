import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { inStudio, NAV_ITEMS } from "@/lib/nav";

describe("the site's places", () => {
  it("are the folders of the studio, which share the editor's state", () => {
    const studio = fileURLToPath(
      new URL("../../app/(studio)", import.meta.url),
    );
    const folders = readdirSync(studio, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `/${entry.name}`);
    expect(["/editor", ...NAV_ITEMS.map(({ href }) => href)].sort()).toEqual(
      folders.sort(),
    );
  });

  it("cover their pages, and nothing else", () => {
    for (const path of ["/editor", "/effects/riso", "/palettes/nes"]) {
      expect(inStudio(path)).toBe(true);
    }
    for (const path of ["/", "/privacy", "/editorial", "/samples/a.png"]) {
      expect(inStudio(path)).toBe(false);
    }
  });
});
