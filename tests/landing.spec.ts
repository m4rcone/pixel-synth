import { expect, test } from "@playwright/test";
import { ALGORITHMS } from "../src/lib/algorithms";
import { variantCode } from "../src/lib/instrument-engine";
import { PALETTE_PRESETS } from "../src/lib/palettes";
import { siteConfig } from "../src/lib/site";
import { pressFold } from "./helpers";

/** Where "previous" from the first algorithm lands: the catalog's last. */
const LAST = ALGORITHMS[ALGORITHMS.length - 1];

test("every internal landing link resolves", async ({ page, request }) => {
  // About sixty pages, one after another: a development server renders
  // each on request, slower while other tests run.
  test.slow();
  await page.goto("/");
  const hrefs = await page
    .locator('a[href^="/"]')
    .evaluateAll((links) => [
      ...new Set(links.map((link) => link.getAttribute("href")!)),
    ]);
  // Strip, instrument, algorithm families, palette cartridges, the print
  // chapter, the gallery's works, FAQ and footer.
  expect(hrefs).toEqual(
    expect.arrayContaining([
      "/editor?sample=1&preset=game-boy",
      "/editor?work=irises&algorithm=floyd-steinberg",
      "/gallery/irises",
      "/algorithms#family-error-diffusion",
      "/algorithms#family-ascii",
      "/algorithms/floyd-steinberg",
      "/algorithms/void-and-cluster",
      "/editor?work=the-great-wave",
      "/privacy",
      "/palettes#palette-grayscale-4",
      "/palettes/pico-8",
      "/algorithms/clustered-dot-halftone-ordered",
      "/algorithms/blue-noise",
      "/gallery/wheat-field-with-cypresses",
      "/editor?preset=pixel-art",
      "/gallery/a-couple-waltzing",
      "/editor?work=horse-in-motion",
      "/editor?sample=animated",
    ]),
  );

  for (const href of hrefs) {
    const [path, anchor] = href.split("#");
    const response = await request.get(path);
    expect(response.status(), href).toBe(200);
    if (anchor) expect(await response.text(), href).toContain(`id="${anchor}"`);
  }
});

test("a palette cartridge opens that palette's page", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("region", { name: "Game Boy, NES, PICO-8, CGA. And yours." })
    .getByRole("link", { name: "PICO-8" })
    .click();

  await expect(page).toHaveURL(/\/palettes\/pico-8$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "PICO-8", exact: true }),
  ).toBeFocused();
});

test("a cartridge without a page opens its card on the palettes page", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("region", { name: "Game Boy, NES, PICO-8, CGA. And yours." })
    .getByRole("link", { name: "Your colors" })
    .click();

  await expect(page).toHaveURL(/\/palettes#group-dynamic$/);
  await expect(page.locator("#group-dynamic")).toBeInViewport();
});

test("the FAQ opens from the keyboard", async ({ page }) => {
  await page.goto("/");
  const question = page.getByText("Is it free and private?");
  await question.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByText(/your images never leave your device/),
  ).toBeVisible();
});

test("the pixel art button waits for the visitor's own image", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Try the pixel art preset" }).click();
  await expect(page).toHaveURL(/\/editor\?preset=pixel-art$/);

  // Nothing is loaded for the visitor: the upload area is shown.
  const input = page.getByLabel(/drop an image/i);
  await expect(input).toBeAttached();
  await expect(
    page.getByRole("application", { name: /image canvas/ }),
  ).toHaveCount(0);

  // Their image gets the preset, sized for it: 250×250 → 111×111.
  await input.setInputFiles("tests/fixtures/sphere-250.png");
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("111");
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Bayer 2×2",
  );
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "PICO-8",
  );
});

test("the hero steps through algorithms and palettes", async ({ page }) => {
  await page.goto("/");
  const hero = page.getByRole("figure").first();
  const link = hero.getByRole("link", { name: "Open this look in the editor" });

  // Opens on Floyd–Steinberg in 1-bit: the editor's defaults, no palette.
  await expect(hero.getByRole("group", { name: "Algorithm" })).toContainText(
    `Floyd–Steinberg01/${ALGORITHMS.length}`,
  );
  await expect(link).toHaveAttribute(
    "href",
    "/editor?work=irises&algorithm=floyd-steinberg",
  );

  // 1-bit isn't a palette, so the counter only numbers the presets.
  const palettes = hero.getByRole("group", { name: "Palette" });
  await expect(palettes).toContainText(`--/${PALETTE_PRESETS.length}`);

  await hero.getByRole("button", { name: "Next palette" }).click();
  await hero.getByRole("button", { name: "Previous algorithm" }).click();
  await expect(palettes).toContainText(`Game Boy01/${PALETTE_PRESETS.length}`);

  // Previous from the first algorithm wraps to the last.
  await expect(
    hero.getByRole("img", {
      name: new RegExp(`dithered with ${LAST.name} and the Game Boy palette`),
    }),
  ).toHaveAttribute("src", `/landing/irises-${LAST.slug}-gameboy.png`);
  await expect(link).toHaveAttribute(
    "href",
    // It draws characters: their size in the picture goes with the names.
    `/editor?work=irises&s=${variantCode(LAST.slug)}&algorithm=${LAST.slug}&palette=gameboy`,
  );
});

test("the hero's look opens Irises in the editor", async ({ page }) => {
  await page.goto("/");
  const hero = page.getByRole("figure").first();
  await hero.getByRole("button", { name: "Next palette" }).click();
  await hero.getByRole("button", { name: "Previous algorithm" }).click();
  await hero
    .getByRole("link", { name: "Open this look in the editor" })
    .click();

  // The work's picture with the link's settings in place of its recipe; the
  // address lets go of the work.
  await expect(page).toHaveURL(
    new RegExp(`/editor\\?s=[\\w-]+&algorithm=${LAST.slug}&palette=gameboy$`),
  );
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("757");
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    LAST.shortName,
  );
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "Game Boy",
  );
  // As the picture has them, 80 to a line: half the size of the default.
  await expect(
    page.getByRole("slider", { name: "Character size" }),
  ).toHaveAttribute("aria-valuenow", "1");
});

test("the landing numbers its chapters", async ({ page }) => {
  await page.goto("/");
  // A leading zero: a palette's "16 · by color" isn't a chapter.
  await expect(page.getByRole("main").getByText(/^0\d · \S/)).toHaveText([
    "01 · Live",
    "02 · How it works",
    "03 · Algorithms",
    "04 · Color",
    "05 · Print",
    "06 · Pixel art and GIFs",
    "07 · Details",
  ]);
});

test("the instrument's controls dither the picture again on the page", async ({
  page,
}) => {
  await page.goto("/");
  const hero = page.getByRole("figure").first();
  const link = hero.getByRole("link", { name: "Open this look in the editor" });
  const live = hero.locator("canvas");
  await expect(live).toBeHidden();

  // From the keyboard, like the editor's own sliders.
  const contrast = hero.getByRole("slider", { name: "Contrast" });
  await expect(contrast).toHaveAttribute("aria-valuetext", "0.00");
  await contrast.focus();
  await page.keyboard.press("End");
  await expect(contrast).toHaveAttribute("aria-valuetext", "1.00");
  await hero.getByRole("checkbox", { name: "Invert" }).check();

  // The editor's engine draws over the pre-rendered picture, which says so,
  // and the link carries what was set.
  await expect(live).toBeVisible();
  await expect(hero).toContainText(/live · \d+ ms/);
  await expect(
    hero.getByRole("img", { name: /adjusted: contrast 1\.00, inverted$/ }),
  ).toBeVisible();
  await expect
    .poll(async () => {
      const href = (await link.getAttribute("href")) ?? "";
      const code = new URL(href, "http://localhost").searchParams.get("s");
      return code && JSON.parse(Buffer.from(code, "base64url").toString());
    })
    .toEqual({ v: 1, scale: null, filters: { contrast: 1 }, invert: true });

  // In the editor: Irises with those settings, at the work's own size.
  await link.click();
  await expect(page).toHaveURL(/\/editor\?s=[\w-]+$/);
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("757");
  await expect(page.getByRole("slider", { name: "Contrast" })).toHaveAttribute(
    "aria-valuetext",
    "1.00",
  );
  await pressFold(page, "More filters");
  await expect(page.getByRole("checkbox", { name: "Invert" })).toBeChecked();
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Floyd–Steinberg",
  );
});

test("the instrument's Reset brings back the picture it opened with", async ({
  page,
}) => {
  await page.goto("/");
  const hero = page.getByRole("figure").first();
  const link = hero.getByRole("link", { name: "Open this look in the editor" });
  const reset = hero.getByRole("button", { name: "Reset" });
  await expect(reset).toHaveAttribute("aria-disabled", "true");

  const edges = hero.getByRole("slider", { name: "Edges" });
  await edges.focus();
  await page.keyboard.press("End");
  await expect(hero.locator("canvas")).toBeVisible();
  await expect(link).toHaveAttribute("href", /\/editor\?work=irises&s=/);
  await expect(reset).toHaveAttribute("aria-disabled", "false");

  // Reset keeps the focus it was given, so the keyboard isn't sent back to
  // the top of the page.
  await reset.focus();
  await page.keyboard.press("Enter");
  await expect(hero.locator("canvas")).toBeHidden();
  await expect(edges).toHaveAttribute("aria-valuetext", "0.00");
  await expect(link).toHaveAttribute(
    "href",
    "/editor?work=irises&algorithm=floyd-steinberg",
  );
  await expect(reset).toBeFocused();
  await expect(reset).toHaveAttribute("aria-disabled", "true");
});

test("a print card says how it works, from the keyboard", async ({ page }) => {
  await page.goto("/");
  const card = page.getByRole("article", { name: "One file per ink." });
  const where = card.getByText("Export, then Plates.");
  await expect(where).toBeHidden();

  await card.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(where).toBeVisible();
  // A plate's name, as the editor writes it.
  await expect(
    card.getByText("the-great-wave-halftone-cmyk-1-cyan-00aeef.png"),
  ).toBeVisible();
});

test("a print figure opens in the editor the way it is shown", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("article", { name: "Knock out the shirt’s color." })
    .getByRole("link", { name: /^open it in the editor\W+Earthrise$/ })
    .click();

  // The work's picture with the figure's settings; the address lets go of
  // the work.
  await expect(page).toHaveURL(/\/editor\?s=[\w-]+$/);
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "NES",
  );
  await pressFold(page, "More options for color");
  await expect(
    page.getByRole("checkbox", { name: "Knock out a color" }),
  ).toBeChecked();
  await expect(page.getByRole("slider", { name: "Feather" })).toHaveAttribute(
    "aria-valuetext",
    "30%",
  );
});

test("a slice of the strip opens the sample in its look", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: /^Game Boy\W.*open this look in the editor$/ })
    .click();

  await expect(page).toHaveURL(/\/editor\?sample=1&preset=game-boy$/);
  // The Game Boy's 160 × 144 pixels' worth, in the sample's shape.
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("186");
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Bayer 4×4",
  );
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "Game Boy",
  );
});

test("a two-palette page switches every preview and editor link", async ({
  page,
}) => {
  await page.goto("/palettes/game-boy");
  await page.waitForLoadState("networkidle");
  const editorLink = page.getByRole("link", {
    name: "Use Game Boy in the editor",
  });
  await expect(editorLink).toHaveAttribute("href", "/editor?palette=gameboy");

  await page
    .getByRole("group", { name: "Palette shown", exact: true })
    .getByRole("button", { name: "Game Boy Pocket" })
    .click();

  await expect(
    page.getByRole("link", { name: "Use Game Boy Pocket in the editor" }),
  ).toHaveAttribute("href", "/editor?palette=gameboy-pocket");
  await expect(
    page.getByRole("button", { name: "Game Boy Pocket" }).last(),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByAltText(/dithered to the Game Boy Pocket palette with Bayer 4×4/),
  ).toHaveAttribute("src", /synthwave-sunset-bayer-4-4-gameboy-pocket\.png/);
});

test("the footer links to the source in a new tab", async ({ page }) => {
  await page.goto("/");
  const link = page
    .getByRole("contentinfo")
    .getByRole("link", { name: /Source on GitHub/ });
  await expect(link).toHaveAttribute("href", siteConfig.links.repository);
  await expect(link).toHaveAttribute("target", "_blank");
});

test("the footer and the privacy page link up", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Privacy", exact: true })
    .click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Your images never leave your device.",
    }),
  ).toBeFocused();
  // The contents link to every section.
  for (const link of await page
    .getByRole("navigation", { name: "On this page" })
    .getByRole("link")
    .all()) {
    const id = (await link.getAttribute("href"))!.slice(1);
    await expect(page.locator(`section[id="${id}"]`)).toHaveCount(1);
  }
});

test("the footer links palettes to their own pages", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(
    footer.getByRole("link", { name: "Game Boy", exact: true }),
  ).toHaveAttribute("href", "/palettes/game-boy");
  // A palette without a page still lands on its card on /palettes.
  await expect(
    footer.getByRole("link", { name: "Grayscale 4", exact: true }),
  ).toHaveAttribute("href", "/palettes#palette-grayscale-4");
});
