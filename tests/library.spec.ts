import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { localePath, TRANSLATED_PATHS } from "../src/i18n/paths";
import { ALGORITHMS } from "../src/lib/algorithms";
import { EFFECTS } from "../src/lib/effects";
import { PALETTE_GUIDES } from "../src/lib/palette-guides";
import { WORKS } from "../src/lib/works";
import { canvasColors, imageFile } from "./helpers";

// The site's own pages: effects, algorithms and palettes. The gallery and the
// home have specs of their own.

/** Every page but the editor, by kind. */
const SITE = {
  "the home and privacy": ["/", "/privacy"],
  effects: ["/effects", ...EFFECTS.map(({ id }) => `/effects/${id}`)],
  algorithms: [
    "/algorithms",
    ...ALGORITHMS.map(({ slug }) => `/algorithms/${slug}`),
  ],
  palettes: [
    "/palettes",
    ...PALETTE_GUIDES.map(({ slug }) => `/palettes/${slug}`),
  ],
  gallery: ["/gallery", ...WORKS.map(({ slug }) => `/gallery/${slug}`)],
  "the pages in Portuguese": TRANSLATED_PATHS.filter(
    (path) => path !== "/editor",
  ).map((path) => localePath("pt-br", path)),
};

const live = (page: Page) => page.locator('[aria-live="polite"]');
const algorithm = (page: Page) =>
  page.getByRole("combobox", { name: "Algorithm" });
const file = (page: Page) => page.getByRole("button", { name: /^Image menu/ });

const photo = () =>
  imageFile("mine.png", 300, 200, (x, y) => [x % 256, (y * 2) % 256, 128]);

test("no link inside the site is broken", async ({ request }) => {
  // About a hundred pages: a development server renders each on request.
  test.setTimeout(180_000);
  const pages = new Map<string, string>();
  const read = async (path: string) => {
    if (!pages.has(path)) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      pages.set(path, await response.text());
    }
    return pages.get(path)!;
  };
  for (const path of Object.values(SITE).flat()) await read(path);

  const links = new Set(
    [...pages].flatMap(([path, html]) =>
      [...html.matchAll(/<a[^>]* href="(\/[^"]*|#[^"]*)"/g)].map(([, href]) =>
        (href.startsWith("#") ? path + href : href).replaceAll("&amp;", "&"),
      ),
    ),
  );
  for (const link of links) {
    const { pathname, hash } = new URL(link, "https://site.test");
    // The editor's settings have tests of their own; a picture is a file.
    const html = pathname.includes(".")
      ? (await request.get(pathname)).ok()
        ? `id="${hash.slice(1)}"`
        : ""
      : await read(pathname);
    if (hash) expect(html, link).toContain(`id="${hash.slice(1)}"`);
    else expect(html, link).not.toBe("");
  }
});

for (const [kind, paths] of Object.entries(SITE)) {
  test(`every page and its titles fit, on a phone or a desktop: ${kind}`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    for (const path of paths) {
      await page.goto(path);
      for (const width of [320, 360, 390, 640, 768, 1024, 1180, 1280, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        const { needs, cut } = await page.evaluate(() => ({
          needs: document.documentElement.scrollWidth,
          // A word wider than its column runs over the picture beside it.
          cut: [...document.querySelectorAll("main .font-display")]
            .filter((title) => title.scrollWidth > title.clientWidth + 8)
            .map((title) => title.textContent),
        }));
        expect(needs, `${path} at ${width} px`).toBeLessThanOrEqual(width);
        expect(cut, `${path} at ${width} px`).toEqual([]);
      }
    }
  });
}

test("an effect's name keeps to its column, beside the pictures", async ({
  page,
}) => {
  for (const path of ["/effects", localePath("pt-br", "/effects")]) {
    await page.goto(path);
    for (const width of [640, 768, 1024, 1180, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const over = await page.locator("main li h2").evaluateAll((names) =>
        names
          .filter((name) => {
            const text = document.createRange();
            text.selectNodeContents(name);
            const column = name.parentElement!.getBoundingClientRect();
            return text.getBoundingClientRect().right > column.right;
          })
          .map((name) => name.textContent),
      );
      expect(over, `${path} at ${width} px`).toEqual([]);
    }
  }
});

test("the home's list of algorithms keeps to a small phone's margins", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ["/", localePath("pt-br", "/")]) {
    await page.goto(path);
    const rows = page.locator("[data-algorithm]");
    const row = await rows.first().boundingBox();
    expect(row!.x, path).toBeGreaterThanOrEqual(16);
    expect(row!.x + row!.width, path).toBeLessThanOrEqual(320 - 16);
    // With the names whole: a year gives way to a long one.
    const cut = await rows.evaluateAll((all) =>
      all
        .filter((one) =>
          [...one.querySelectorAll("a span")].some(
            (part) => part.scrollWidth > part.clientWidth,
          ),
        )
        .map((one) => one.textContent),
    );
    expect(cut, path).toEqual([]);
  }
});

test("a recipe's sizes stay on one line where its columns are narrowest", async ({
  page,
}) => {
  for (const path of ["/effects/risograph", "/effects/ascii-art"]) {
    for (const address of [path, localePath("pt-br", path)]) {
      await page.goto(address);
      for (const width of [320, 1024]) {
        await page.setViewportSize({ width, height: 800 });
        const broken = await page.locator("main dd span").evaluateAll((all) =>
          all
            .filter((value) => {
              const text = document.createRange();
              text.selectNodeContents(value);
              const lines = [...text.getClientRects()].map(({ top }) => top);
              return / px$/.test(value.textContent!) && new Set(lines).size > 1;
            })
            .map((value) => value.textContent),
        );
        expect(broken, `${address} at ${width} px`).toEqual([]);
      }
    }
  }
});

test("an effect's settings go to the editor with the visitor's image", async ({
  page,
}) => {
  await page.goto("/effects/halftone");
  const recipe = page
    .getByRole("region", { name: "Settings to start from" })
    .getByRole("listitem")
    .filter({ hasText: "Big dots, two colors" });
  await recipe.getByLabel("Use on my image").setInputFiles(await photo());

  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(file(page)).toContainText("mine.png");
  await expect(algorithm(page)).toHaveText("Halftone");
  // As the page lists them.
  for (const [name, value] of [
    ["Screen size", "11 px"],
    ["Screen angle", "15°"],
    ["Contrast", "0.10"],
  ]) {
    await expect(page.getByRole("slider", { name })).toHaveAttribute(
      "aria-valuetext",
      value,
    );
  }
  await expect
    .poll(async () => (await canvasColors(page)).slice(0, 2).sort())
    .toEqual(["#2b2bff", "#ffc2d9"]);
});

test("an effect's picture opens in the editor as it is shown", async ({
  page,
}) => {
  await page.goto("/effects/pixel-art");
  await page
    .getByRole("region", { name: "Settings to start from" })
    .getByRole("listitem")
    .filter({ hasText: "Game Boy" })
    .getByRole("link", { name: "Open this one" })
    .click();
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(file(page)).toContainText("parked.jpg");
  await expect(algorithm(page)).toHaveText("Bayer 4×4");
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "Game Boy",
  );
});

test("an algorithm opens in the editor on an image, or on the bust", async ({
  page,
}) => {
  await page.goto("/algorithms/stucki");
  // Under the header, the picture splits with the arrows.
  const divider = page.getByRole("slider", {
    name: "Compare with the original",
  });
  await divider.press("Home");
  await expect(divider).toHaveAttribute("aria-valuetext", "0% original");
  await divider.press("ArrowRight");
  await expect(divider).toHaveAttribute("aria-valuetext", "4% original");

  await page.getByRole("link", { name: "Open this one" }).first().click();
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(file(page)).toContainText("marble.jpg");
  await expect(algorithm(page)).toHaveText("Stucki");

  await page.goto("/algorithms/void-and-cluster");
  await page
    .getByRole("article")
    .getByLabel("Choose an image")
    .first()
    .setInputFiles(await photo());
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(file(page)).toContainText("mine.png");
  await expect(algorithm(page)).toHaveText("Void-and-Cluster");
});

test("the filters show one family, or one group, at a time", async ({
  page,
}) => {
  await page.goto("/algorithms");
  await page.waitForLoadState("networkidle");
  const family = (name: string) =>
    page.getByRole("region", { name, exact: true });
  const ordered = family("Ordered");
  const diffusion = family("Error diffusion");
  await page
    .getByRole("group", { name: "Show algorithms" })
    .getByRole("button", { name: /^Ordered/ })
    .click();
  await expect(ordered).toBeVisible();
  await expect(diffusion).toBeHidden();
  await expect(
    page.getByRole("status").filter({ hasText: /^Showing/ }),
  ).toHaveText("Showing the 7 Ordered algorithms");
  // An address inside a hidden family brings it back.
  await page.evaluate(() => {
    location.hash = "algorithm-atkinson";
  });
  await expect(diffusion).toBeVisible();
  await expect(page.locator("#algorithm-atkinson")).toBeInViewport();

  await page.goto("/palettes");
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("group", { name: "Show palettes" })
    .getByRole("button", { name: /^Print and photo/ })
    .click();
  await expect(
    page.getByRole("region", { name: "Consoles and computers" }),
  ).toBeHidden();
  await expect(
    page.getByRole("heading", { level: 3, name: /^Cyanotype/ }),
  ).toBeVisible();
});

test("a palette's codes are copied, a color or all, and downloaded", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  await page.goto("/palettes/game-boy");
  await page.waitForLoadState("networkidle");
  const codes = page.getByRole("region", { name: "Hex codes" });

  const darkest = codes
    .getByRole("list", { name: "Game Boy colors" })
    .getByRole("button")
    .first();
  await darkest.click();
  await expect(darkest).toContainText("Copied");
  expect(await clipboard()).toBe("#0F380F");

  await codes.getByRole("button", { name: "Copy all 4" }).last().click();
  await expect.poll(clipboard).toBe("#181818\n#4A5138\n#8C926B\n#C5CAA4");

  const download = page.waitForEvent("download");
  await codes.getByRole("link", { name: "Download the .hex" }).first().click();
  const hex = await download;
  expect(hex.suggestedFilename()).toMatch(/\.hex$/);
  expect(readFileSync(await hex.path(), "utf8")).toBe(
    "0F380F\n306230\n8BAC0F\n9BBC0F\n",
  );
});

test("a color that can't be copied says so", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("blocked"));
  });
  await page.goto("/palettes/game-boy");
  await page.waitForLoadState("networkidle");
  const color = page
    .getByRole("list", { name: "Game Boy colors" })
    .getByRole("button")
    .first();
  await color.click();
  await expect(color).toContainText("Not copied");
  await expect(
    page.getByRole("status").filter({ hasText: "blocked the clipboard" }),
  ).toBeAttached();
  await expect(color).toContainText("0F380F");
});

test("a palette opens in the editor in its colors", async ({ page }) => {
  await page.goto("/palettes/nes");
  await page
    .getByRole("article")
    .getByLabel("Choose an image")
    .first()
    .setInputFiles(await photo());
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(file(page)).toContainText("mine.png");
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "NES",
  );
});

test("a strip of works moves with its buttons", async ({ page }) => {
  await page.goto("/effects/halftone");
  await page.waitForLoadState("networkidle");
  const strip = page.getByRole("region", { name: "More halftones" });
  const row = strip.getByRole("list");
  const before = strip.getByRole("button", { name: "Previous works" });
  await expect(before).toBeDisabled();
  await strip.getByRole("button", { name: "More works" }).click();
  await expect
    .poll(() => row.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(100);
  await expect(before).toBeEnabled();
});

test("the next page of a kind is one link away", async ({ page }) => {
  await page.goto("/effects");
  await page
    .getByRole("link", { name: "Halftone", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/effects\/halftone$/);
  await page
    .getByRole("navigation", { name: "Next effect" })
    .getByRole("link")
    .click();
  await expect(page).toHaveURL(/\/effects\/risograph$/);
  await page
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link", { name: "Effects" })
    .click();
  await expect(page).toHaveURL(/\/effects$/);
});

test("the demo of error diffusion scans in view, and pauses", async ({
  page,
}) => {
  await page.goto("/algorithms");
  await page.waitForLoadState("networkidle");
  const demo = page.getByRole("region", {
    name: "Error diffusion, one pixel at a time",
  });
  await expect(
    demo.getByRole("button", { name: "Play the scan" }),
  ).toBeAttached();
  await demo.getByRole("figure").scrollIntoViewIfNeeded();
  await demo.getByRole("button", { name: "Pause the scan" }).click();
  await expect(
    demo.getByRole("button", { name: "Play the scan" }),
  ).toBeVisible();
  // The kernel is the visitor's to change.
  await demo.getByRole("button", { name: "Atkinson" }).click();
  await expect(demo.getByRole("img", { name: /with Atkinson/ })).toBeVisible();
});

test("a page downloads its own pictures only, not those of its links", async ({
  page,
}) => {
  const pictures: string[] = [];
  page.on("request", (request) => {
    const { protocol, pathname } = new URL(request.url());
    if (protocol !== "data:" && request.resourceType() === "image") {
      pictures.push(pathname);
    }
  });
  await page.goto("/privacy", { waitUntil: "networkidle" });
  // The page has none; its top bar links to four that open with pictures.
  await expect(
    page.getByRole("banner").getByRole("link", { name: "Gallery" }),
  ).toBeVisible();
  expect(pictures).toEqual([]);
});
