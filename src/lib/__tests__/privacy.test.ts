import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(process.cwd(), "src");

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory())
      return entry === "__tests__" ? [] : sources(path);
    return /\.tsx?$/.test(entry) ? [path] : [];
  });
}

// /privacy tells visitors what the site keeps in their browser and what
// Google Analytics receives. A new key or event here means a new line on that
// page (and a new date in siteConfig.pageUpdates).
describe("browser storage", () => {
  it("holds only what the privacy page lists", () => {
    const keys = new Set(
      sources(SRC).flatMap((file) =>
        [
          ...readFileSync(file, "utf8").matchAll(
            /["'`](pixelsynth:[a-z0-9-]+)["'`]/g,
          ),
        ].map((match) => match[1]),
      ),
    );
    expect([...keys].sort()).toEqual([
      "pixelsynth:analytics-consent",
      "pixelsynth:custom-palette",
      "pixelsynth:presets",
    ]);
  });
});

describe("analytics events", () => {
  it("are only the ones the privacy page lists", () => {
    const source = readFileSync(join(SRC, "lib", "track.ts"), "utf8");
    const start = source.indexOf("type Events = {");
    const block = source.slice(start, source.indexOf("\n};", start));
    const events = [...block.matchAll(/^ {2}([a-z_]+):/gm)].map(
      (match) => match[1],
    );
    expect(events.sort()).toEqual([
      "export",
      "export_failed",
      "image_copied",
      "image_loaded",
      "preset_applied",
      "share_link_copied",
    ]);
  });
});
