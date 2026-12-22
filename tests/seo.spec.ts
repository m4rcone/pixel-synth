import { expect, test } from "@playwright/test";
import { ALGORITHMS } from "../src/lib/algorithms";
import { EFFECTS } from "../src/lib/effects";
import { PALETTE_GUIDES } from "../src/lib/palette-guides";
import { pictureUrl } from "../src/lib/picture-url";
import { siteConfig } from "../src/lib/site";
import VERSIONS from "../src/data/picture-versions.json";
import { WORKS } from "../src/lib/works";

const PAGES = [
  "/",
  "/editor",
  "/effects",
  "/algorithms",
  "/palettes",
  "/gallery",
  "/privacy",
  ...EFFECTS.map((effect) => `/effects/${effect.id}`),
  ...ALGORITHMS.map((algorithm) => `/algorithms/${algorithm.slug}`),
  ...PALETTE_GUIDES.map((guide) => `/palettes/${guide.slug}`),
  ...WORKS.map((work) => `/gallery/${work.slug}`),
];

/** The pictures a tag asks for, the ones through the optimizer included. */
const pictures = (tag: string) =>
  [
    ...tag
      .replaceAll("/_next/image?url=", "")
      .replace(/%(?:2F|3F|3D)/g, decodeURIComponent)
      .matchAll(
        /(?<=[" ])\/([\w-]+)\/[^"\s]+?\.(?:png|jpg|webp|gif|svg)([^"\s&]*)/g,
      ),
  ].map(([, folder, query]) => ({ folder, query }));

test("the sitemap lists every page", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBe(true);
  const xml = await response.text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, url]) => new URL(url).pathname,
  );
  expect(urls.sort()).toEqual([...PAGES].sort());
});

test("robots.txt points at the sitemap", async ({ request }) => {
  const text = await (await request.get("/robots.txt")).text();
  expect(text).toContain(`Sitemap: ${siteConfig.url}/sitemap.xml`);
});

test("a browser may keep a picture, but not the page beside it", async ({
  request,
}) => {
  const caching = async (path: string) =>
    (await request.get(path)).headers()["cache-control"];
  // A development server checks every picture again; CI runs the build.
  expect(await caching(pictureUrl("/gallery/v8.png"))).toContain(
    process.env.CI ? "immutable" : "public",
  );
  expect(await caching("/gallery/v8.png")).toContain("max-age=0");
  expect(await caching("/gallery/v8?v=1")).not.toContain("immutable");
});

test("every page has what a search result shows, and only once", async ({
  request,
}) => {
  // About a hundred pages: a development server renders each on request.
  test.setTimeout(180_000);
  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();
  for (const path of PAGES) {
    const html = await (await request.get(path)).text();
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    expect(canonical, path).toBe(`${siteConfig.url}${path}`.replace(/\/$/, ""));

    const title = html.match(/<title>([^<]+)<\/title>/)![1];
    const description = html.match(
      /<meta name="description" content="([^"]+)"/,
    )![1];
    expect(titles.get(title), `${path}: ${title}`).toBeUndefined();
    expect(descriptions.get(description), path).toBeUndefined();
    titles.set(title, path);
    descriptions.set(description, path);
    const text = description.replace(/&#x27;|&amp;|&quot;/g, "'");
    expect(text.length, `${path}: ${text}`).toBeLessThanOrEqual(160);

    // One title on the page; the editor's shows once it is drawn.
    if (path !== "/editor") {
      expect(html.match(/<h1[ >]/g), path).toHaveLength(1);
    }
    // Every picture says what it shows, or that it is decoration.
    for (const [image] of html.matchAll(/<img [^>]*>/g)) {
      expect(image, path).toMatch(/ alt="/);
    }
    // And every address carries the version of its folder, or a browser that
    // saw an older picture would show that one. The editor's are checked
    // again each time instead.
    if (path !== "/editor") {
      for (const [tag] of html.matchAll(/<(?:img|source|link) [^>]*>/g)) {
        for (const { folder, query } of pictures(tag)) {
          const version = VERSIONS[folder as keyof typeof VERSIONS];
          if (version) expect(query, `${path}: ${tag}`).toBe(`?v=${version}`);
        }
      }
    }
    for (const [, json] of html.matchAll(
      /<script type="application\/ld\+json">([^<]*)<\/script>/g,
    )) {
      for (const item of [JSON.parse(json)].flat()) {
        expect(item["@context"], path).toBe("https://schema.org");
        expect(item["@type"], path).toBeTruthy();
      }
    }
  }
});

test("an address that isn't there is a 404, and no page's double", async ({
  request,
}) => {
  const page = await request.get("/gallery/not-a-work");
  expect(page.status()).toBe(404);
  const html = await page.text();
  expect(html).toMatch(/<meta name="robots" content="noindex/);
  expect(html).not.toContain('rel="canonical"');

  // Nor is there a social image for one.
  for (const path of [
    `/effects/${EFFECTS[0].id}`,
    `/algorithms/${ALGORITHMS[0].slug}`,
    `/palettes/${PALETTE_GUIDES[0].slug}`,
    `/gallery/${WORKS[0].slug}`,
  ]) {
    const [, image] = (await (await request.get(path)).text()).match(
      /<meta property="og:image" content="([^"]+)"/,
    )!;
    const { pathname } = new URL(image);
    const missing = pathname.replace(path.split("/")[2], "not-one");
    expect((await request.get(pathname)).status(), pathname).toBe(200);
    expect((await request.get(missing)).status(), missing).toBe(404);
  }
});

test("Open Graph images render", async ({ request }) => {
  for (const path of [
    "/",
    "/effects",
    `/effects/${EFFECTS[0].id}`,
    "/algorithms",
    `/algorithms/${ALGORITHMS[0].slug}`,
    "/palettes",
    `/palettes/${PALETTE_GUIDES[0].slug}`,
    "/gallery",
    // A still, and an animation (its card is a still too).
    "/gallery/v8",
    "/gallery/horse-in-motion",
    "/privacy",
  ]) {
    const html = await (await request.get(path)).text();
    const image = html.match(
      /<meta property="og:image" content="([^"]+)"/,
    )?.[1];
    expect(image, path).toBeTruthy();
    const response = await request.get(new URL(image!).pathname);
    expect(response.headers()["content-type"], path).toBe("image/png");
    const png = await response.body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)], path).toEqual([
      1200, 630,
    ]);
  }
});
