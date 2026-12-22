import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/lib/editor/settings";
import { bugReportContext, bugReportUrl } from "@/lib/feedback";

const context = {
  settings: {
    ...DEFAULT_SETTINGS,
    algorithm: "atkinson" as const,
    scale: 0.35,
    color: {
      ...DEFAULT_SETTINGS.color,
      mode: "palette" as const,
      palette: "custom" as const,
      custom: ["#123456", "#abcdef"],
    },
  },
  status: "ready" as const,
  source: { width: 1800, height: 1200 },
  result: { width: 630, height: 420 },
  userAgent: "Mozilla/5.0 (Test)",
};

type Leaf = { path: string; value: unknown };

/** Every single setting, with its default. */
const leaves = (value: object, path = ""): Leaf[] =>
  Object.entries(value).flatMap(([key, inner]) =>
    typeof inner === "object" && inner && !Array.isArray(inner)
      ? leaves(inner, `${path}${key}.`)
      : [{ path: path + key, value: inner }],
  );
const LEAVES = leaves(DEFAULT_SETTINGS);

/** The defaults with these settings at other values. */
function withChanged(...changed: Leaf[]) {
  const settings = structuredClone(DEFAULT_SETTINGS);
  for (const { path, value } of changed) {
    const keys = path.split(".");
    const last = keys.pop()!;
    const parent = keys.reduce<Record<string, unknown>>(
      (object, key) => object[key] as Record<string, unknown>,
      settings,
    );
    parent[last] = Array.isArray(value)
      ? [...value, "#123456"]
      : typeof value === "number"
        ? value + 1
        : typeof value === "boolean"
          ? !value
          : "Secret 42";
  }
  return settings;
}
const report = (settings: typeof DEFAULT_SETTINGS) =>
  bugReportContext({ ...context, settings });

describe("bug report link", () => {
  it("describes the settings, sizes and browser", () => {
    const text = bugReportContext(context);
    expect(text).toContain("Algorithm: atkinson");
    expect(text).toContain("Color: palette custom (match by color)");
    expect(text).toContain("Processing scale: 35%");
    expect(text).toContain("Image: 1800 × 1200 px");
    expect(text).toContain("Output: 630 × 420 px");
    expect(text).toContain("Browser: Mozilla/5.0 (Test)");
  });

  it("tells every setting that changed", () => {
    expect(report(DEFAULT_SETTINGS)).toContain("Changed settings: none");
    expect(LEAVES.length).toBeGreaterThan(40);
    for (const leaf of LEAVES) {
      const text = report(withChanged(leaf));
      expect(text, leaf.path).not.toBe(report(DEFAULT_SETTINGS));
    }
    expect(
      report({
        ...DEFAULT_SETTINGS,
        diffusion: 0.5,
        invert: true,
        background: null,
        screen: { ...DEFAULT_SETTINGS.screen, size: 12 },
      }),
    ).toContain(
      "Changed settings: diffusion 0.5, screen.size 12, invert true, background null\n",
    );
  });

  it("never includes custom colors or typed text", () => {
    expect(bugReportContext(context)).not.toMatch(/#123456|#abcdef/i);
    expect(bugReportContext(context)).toContain(
      "color.custom (not shown, 2 long)",
    );
    // Settings that hold text. A new one shows here first: if the visitor
    // writes it, feedback.ts keeps it out of the report.
    const texts = LEAVES.filter(({ value }) => typeof value === "string");
    expect(
      texts
        .filter((leaf) => !report(withChanged(leaf)).includes("Secret 42"))
        .map(({ path }) => path),
    ).toEqual(["ascii.custom", "ascii.text"]);
    expect(texts.map(({ path }) => path)).toEqual([
      "algorithm",
      "scan",
      "screen.shape",
      "ascii.set",
      "ascii.custom",
      "ascii.text",
      "background",
      "tones.highlights.color",
      "tones.midtones.color",
      "tones.shadows.color",
      "color.mode",
      "color.palette",
      "color.match",
      "tile",
      "knockout.color",
    ]);
  });

  it("pre-fills the bug form within GitHub's URL limit", () => {
    const url = new URL(bugReportUrl(context));
    expect(url.pathname).toBe("/m4rcone/pixel-synth/issues/new");
    expect(url.searchParams.get("template")).toBe("bug.yml");
    expect(url.searchParams.get("context")).toBe(bugReportContext(context));
    expect(url.toString().length).toBeLessThan(8000);
    // With everything changed too.
    const all = withChanged(...LEAVES);
    expect(report(all)).toMatch(/diffusion 2, .*knockout\.feather 11\n/);
    expect(bugReportUrl({ ...context, settings: all }).length).toBeLessThan(
      8000,
    );
  });

  it("works before an image is loaded", () => {
    const text = bugReportContext({
      ...context,
      settings: DEFAULT_SETTINGS,
      status: "empty",
      source: null,
      result: null,
    });
    expect(text).toContain("Image: none");
    expect(text).toContain("Color: 1-bit, 1 dot color");
  });
});
