import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(process.cwd(), "src");

const files = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory())
      return entry.name === "__tests__" ? [] : files(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });

/** The file an import inside the site names; null for a package. */
function resolve(from: string, name: string): string | null {
  if (!/^(@\/|\.)/.test(name)) return null;
  const path = name.startsWith("@/")
    ? join(SRC, name.slice(2))
    : join(dirname(from), name);
  const found = [
    path,
    `${path}.ts`,
    `${path}.tsx`,
    join(path, "index.ts"),
    join(path, "index.tsx"),
  ].find((file) => existsSync(file) && statSync(file).isFile());
  // JSON, styles and the like hold no imports.
  return found && /\.tsx?$/.test(found) ? found : null;
}

const known = new Map<string, string[]>();

/** What a file brings with it when it loads: not types, which are gone. */
function imports(file: string): string[] {
  const before = known.get(file);
  if (before) return before;
  const code = readFileSync(file, "utf8");
  const names = [
    ...code.matchAll(
      /^(?:import|export)\s+(?!type\b)([^"';]*?\sfrom\s+)?["']([^"']+)["']/gm,
    ),
  ]
    .filter(([, what = ""]) => {
      const named = /^\{([^}]*)\}\s+from\s+$/.exec(what.trimStart());
      const all = named?.[1].split(",").map((name) => name.trim());
      // Every name in the braces a type: nothing is left of it either.
      return !all?.filter(Boolean).every((name) => name.startsWith("type "));
    })
    .map(([, , name]) => name);
  // What loads later is the browser's too.
  for (const [, name] of code.matchAll(/\bimport\(\s*["']([^"']+)["']/g)) {
    names.push(name);
  }
  const found = names.flatMap((name) => resolve(file, name) ?? []);
  known.set(file, found);
  return found;
}

/** Every file that comes with one, and how it is reached. */
function reached(from: string): Map<string, string[]> {
  const ways = new Map([[from, [from]]]);
  for (const [file, way] of ways) {
    for (const next of imports(file)) {
      if (!ways.has(next)) ways.set(next, [...way, next]);
    }
  }
  return ways;
}

const isClient = (file: string) =>
  /^\s*["']use client["']/.test(readFileSync(file, "utf8"));

const PROVIDER = /^i18n\/([a-z-]+)\/[a-z-]+-provider\.tsx$/;
const DICTIONARY = /^i18n\/(en|pt-br)\//;

/** The ways from what runs in the browser to a language's texts. */
const ways = files(SRC)
  .filter((file) => isClient(file) || file.endsWith("render.worker.ts"))
  .flatMap((file) =>
    [...reached(file).values()].map((way) =>
      way.map((step) => relative(SRC, step)),
    ),
  );

describe("what runs in the browser", () => {
  it("is followed through its imports", () => {
    const editor = ways.filter(
      ([first]) => first === "components/editor/editor-page.tsx",
    );
    const last = editor.map((way) => way.at(-1));
    expect(last).toContain("components/editor/save-button.tsx");
    // Loaded later, by import().
    expect(last).toContain("lib/editor/render-client.ts");
  });

  it("loads no texts but its language's, from that language's provider", () => {
    const wrong = ways.filter((way) => {
      const language = PROVIDER.exec(way[0])?.[1];
      const texts = DICTIONARY.exec(way.at(-1)!)?.[1];
      return texts !== undefined && texts !== language;
    });
    expect(wrong).toEqual([]);
  });

  it("never reaches the texts of every language at once", () => {
    const wrong = ways.filter((way) => way.at(-1) === "i18n/pages.ts");
    expect(wrong).toEqual([]);
  });
});
