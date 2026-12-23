import { expect, test, type Page } from "@playwright/test";
import { worksWith } from "../src/lib/works";

// From one page to another and back: the place on it, its filter, the focus.

const title = (page: Page) => page.getByRole("heading", { level: 1 });
const place = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

for (const [library, href] of [
  ["/gallery", "/gallery/tiger"],
  ["/effects", "/effects/engraving"],
  ["/algorithms", "/algorithms/yliluoma"],
  ["/palettes", "/palettes/nes"],
  ["/pt-br/galeria", "/pt-br/galeria/tiger"],
]) {
  test(`Back returns to the link that was followed: ${library}`, async ({
    page,
  }) => {
    await page.goto(library);
    await page.waitForLoadState("networkidle");
    const link = page.locator(`main a[href="${href}"]`).first();
    await link.hover();
    const left = await place(page);
    expect(left).toBeGreaterThan(400);

    await link.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(title(page)).toBeFocused();
    expect(await place(page)).toBe(0);

    await page.goBack();
    await expect(link).toBeFocused();
    await expect.poll(() => place(page)).toBe(left);

    // Forward opens it as the link did.
    await page.goForward();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(title(page)).toBeFocused();
  });
}

test("Back finds the gallery filtered as it was, the menu finds it whole", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.waitForLoadState("networkidle");
  const filter = (name: RegExp) =>
    page
      .getByRole("group", { name: "Show works by effect" })
      .getByRole("button", { name });
  const all = await page.locator('main a[href^="/gallery/"]:visible').count();
  const [first, ...others] = worksWith("engraving");
  const works = page.locator('main a[href^="/gallery/"]:visible');

  await filter(/^Engraving/).click();
  await expect(works).toHaveCount(others.length + 1);
  await works.filter({ hasText: first.title }).click();
  await expect(title(page)).toHaveText(first.title);
  await page.goBack();
  await expect(filter(/^Engraving/)).toHaveAttribute("aria-pressed", "true");
  await expect(works).toHaveCount(others.length + 1);

  await page.reload();
  await expect(filter(/^Engraving/)).toHaveAttribute("aria-pressed", "true");
  await expect(works).toHaveCount(others.length + 1);

  const menu = page.getByRole("banner").getByRole("navigation");
  await menu.getByRole("link", { name: "Palettes" }).click();
  await expect(page).toHaveURL(/\/palettes$/);
  await expect(page.locator("#palette-gameboy")).toBeVisible();
  await menu.getByRole("link", { name: "Gallery" }).click();
  await expect(page).toHaveURL(/\/gallery$/);
  await expect(filter(/^All/)).toHaveAttribute("aria-pressed", "true");
  await expect(works).toHaveCount(all);
});

test("a link to a palette the filter hides shows it", async ({ page }) => {
  await page.goto("/palettes");
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("group", { name: "Show palettes" })
    .getByRole("button", { name: /^Consoles/ })
    .click();
  const palette = page.locator("#palette-grayscale-4");
  await expect(palette).toBeHidden();
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Grayscale 4", exact: true })
    .click();
  await expect(page).toHaveURL(/#palette-grayscale-4$/);
  await expect(palette).toBeInViewport();
});

test("the logo leads the focus to the home's title", async ({ page }) => {
  await page.goto("/privacy");
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "PixelSynth home" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(title(page)).toBeFocused();
});

test.describe("on a phone held sideways", () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test("a work opens at its top, not at the title under it", async ({
    page,
  }) => {
    await page.goto("/gallery");
    await page.waitForLoadState("networkidle");
    await page.locator('main a[href="/gallery/v8"]').click();
    await expect(title(page)).toBeFocused();
    expect(await place(page)).toBe(0);
  });
});
