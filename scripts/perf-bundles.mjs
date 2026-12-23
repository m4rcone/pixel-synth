import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { gzipSync } from "node:zlib";
import vm from "node:vm";

const projectRoot = process.cwd();
const nextDir = join(projectRoot, ".next");
const appServerDir = join(nextDir, "server", "app");
const staticDir = join(nextDir, "static");

if (!existsSync(appServerDir)) {
  console.error(
    "No .next/server/app directory found. Run `npm run build` first.",
  );
  process.exit(1);
}

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function routeFromManifestKey(key) {
  if (key === "/page") return "/";

  return (
    key
      .replace(/\/page$/, "")
      .replace(/\/\([^/]+?\)/g, "")
      .replace(/\/+/g, "/") || "/"
  );
}

function loadManifest(file) {
  const context = { globalThis: {} };
  vm.createContext(context);
  vm.runInContext(readFileSync(file, "utf8"), context, {
    filename: relative(projectRoot, file),
  });

  return context.globalThis.__RSC_MANIFEST ?? {};
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

/** Raw and gzipped bytes of chunks (paths as the manifests list them). */
function measure(chunks) {
  return [...chunks].reduce(
    (totals, chunk) => {
      const path = join(staticDir, chunk.replace(/^static\//, ""));
      if (!existsSync(path)) return totals;

      const source = readFileSync(path);
      totals.raw += source.byteLength;
      totals.gzip += gzipSync(source).byteLength;
      return totals;
    },
    { raw: 0, gzip: 0 },
  );
}

/**
 * What a route's manifest lists and its page doesn't load: the 404, which is
 * a page of its own, and the routes that draw the share images.
 */
const NOT_ITS_OWN = /\/(global-not-found|opengraph-image--metadata)$/;

const manifestFiles = walk(appServerDir).filter((file) =>
  file.endsWith("page_client-reference-manifest.js"),
);

const routes = manifestFiles
  .flatMap((file) => {
    const manifestByRoute = loadManifest(file);

    return Object.entries(manifestByRoute).map(([key, manifest]) => {
      const chunks = new Set(
        Object.entries(manifest.entryJSFiles ?? {}).flatMap(([entry, files]) =>
          NOT_ITS_OWN.test(entry) ? [] : files,
        ),
      );
      return {
        route: routeFromManifestKey(key),
        chunks: chunks.size,
        ...measure(chunks),
      };
    });
  })
  .filter((row) => !row.route.startsWith("/_"))
  .sort((a, b) => a.route.localeCompare(b.route));

// Web workers load their own chunks, which no route manifest lists:
// Turbopack writes each one's bootstrap file and chunk list into the page
// code that starts it.
const WORKER = /"(static\/chunks\/turbopack-worker-[^"]+\.js)",\[([^\]]*)\]/g;
const workers = new Map();
for (const file of walk(join(staticDir, "chunks"))) {
  if (!file.endsWith(".js")) continue;
  for (const [, entry, list] of readFileSync(file, "utf8").matchAll(WORKER)) {
    const listed = [...list.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
    workers.set(entry, new Set([entry, ...listed]));
  }
}
const workerRows = [...workers.values()].map((chunks, i) => ({
  route: workers.size > 1 ? `worker ${i + 1}` : "worker",
  chunks: chunks.size,
  ...measure(chunks),
}));

const rows = [...routes, ...workerRows];

console.log("| Route | JS chunks | Raw | Gzip |");
console.log("| --- | ---: | ---: | ---: |");
for (const row of rows) {
  console.log(
    `| ${row.route} | ${row.chunks} | ${formatBytes(row.raw)} | ${formatBytes(row.gzip)} |`,
  );
}

// --check: every route and worker within its gzip budget, in KB.
if (process.argv.includes("--check")) {
  const file = join(projectRoot, "scripts", "bundle-budget.json");
  const budget = JSON.parse(readFileSync(file, "utf8")).gzipKB;
  const failures = [];
  if (!workerRows.length) {
    failures.push(
      "No web worker found in the build: the render worker can't be measured.",
    );
  }
  for (const row of rows) {
    const limit = budget[row.route];
    if (limit === undefined) {
      failures.push(
        `${row.route} has no budget in ${relative(projectRoot, file)}.`,
      );
    } else if (row.gzip > limit * 1024) {
      failures.push(
        `${row.route} is ${formatBytes(row.gzip)} gzipped, over its ${limit} KB budget.`,
      );
    }
  }
  for (const route of Object.keys(budget)) {
    if (!rows.some((row) => row.route === route)) {
      failures.push(`${route} has a budget but isn't in the build.`);
    }
  }
  if (failures.length) {
    console.error(`\n${failures.join("\n")}`);
    process.exit(1);
  }
  console.log("\nEvery route and worker is within its budget.");
}
