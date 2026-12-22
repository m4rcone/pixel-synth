import { expect, test, type Page } from "@playwright/test";

const SPHERE = "tests/fixtures/sphere-250.png";

const live = (page: Page) => page.locator('[aria-live="polite"]');
const question = (page: Page) =>
  page.getByRole("alertdialog", { name: "Leave without saving?" });
const place = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name, exact: true });
/** The header's way in, on every page but the editor's own. */
const openEditor = (page: Page) =>
  page.getByRole("banner").getByRole("link", { name: "Open editor" });

/** Opens the visitor's own image in the (already open) empty editor. */
async function openOwnImage(page: Page) {
  await page.locator("#image-upload").setInputFiles(SPHERE);
  await expect(live(page)).toContainText("Rendered image is ready");
}

/** The bar's file pill, while it names that image. */
const openImage = (page: Page) =>
  page.getByRole("button", { name: /^Image menu\W+sphere-250\.png/ });

test("the logo and Privacy ask before dropping unsaved work", async ({
  page,
}) => {
  await page.goto("/editor");
  await openOwnImage(page);
  const logo = page.getByRole("link", { name: "PixelSynth home" });

  await logo.click();
  await expect(question(page)).toBeVisible();
  await question(page).getByRole("button", { name: "Stay" }).click();
  await expect(question(page)).toBeHidden();
  await expect(logo).toBeFocused();
  await expect(page).toHaveURL(/\/editor$/);
  await expect(openImage(page)).toBeVisible();

  // The other pages of the studio keep the work: no question on the way.
  await place(page, "Algorithms").click();
  await expect(page).toHaveURL(/\/algorithms$/);
  const privacy = page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Privacy" });
  await privacy.click();
  await expect(question(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(privacy).toBeFocused();
  await openEditor(page).click();
  await expect(openImage(page)).toBeVisible();

  // Leaving goes where the link goes, and asks once.
  await logo.click();
  await question(page).getByRole("button", { name: "Leave" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(question(page)).toBeHidden();
});

test("a sample cropped is work to ask about, until it is undone", async ({
  page,
}) => {
  await page.goto("/editor?sample=1");
  await expect(live(page)).toContainText("Rendered image is ready");
  const menu = page.getByRole("button", { name: /^Image menu/ });
  await menu.click();
  await page.getByRole("button", { name: "Crop and rotate…" }).click();
  const tool = page.getByRole("dialog", { name: "Crop and rotate" });
  await tool.getByRole("button", { name: "Rotate left" }).click();
  await tool.getByRole("button", { name: "Apply" }).click();
  await expect(menu).toContainText("1200 × 1800");

  const logo = page.getByRole("link", { name: "PixelSynth home" });
  await logo.click();
  await question(page).getByRole("button", { name: "Stay" }).click();
  await expect(question(page)).toBeHidden();
  // Replaced and brought back, too.
  await page.locator("#image-replace").setInputFiles(SPHERE);
  await expect(menu).toContainText("250 × 250");
  await page.getByRole("status").getByRole("button", { name: "Undo" }).click();
  await expect(menu).toContainText("1200 × 1800");
  await logo.click();
  await question(page).getByRole("button", { name: "Stay" }).click();
  await expect(question(page)).toBeHidden();

  await menu.click();
  await page.getByRole("button", { name: "Crop and rotate…" }).click();
  await tool.getByRole("button", { name: "Reset" }).click();
  await tool.getByRole("button", { name: "Apply" }).click();
  await expect(menu).toContainText("1800 × 1200");
  await logo.click();
  await expect(page).toHaveURL(/\/$/);
  await expect(question(page)).toBeHidden();
});

test("work that is saved, or a sample as it came, leaves without a question", async ({
  page,
}) => {
  await page.goto("/editor?sample=1");
  await expect(live(page)).toContainText("Rendered image is ready");
  await page.getByRole("link", { name: "PixelSynth home" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(question(page)).toBeHidden();

  await openEditor(page).click();
  await openOwnImage(page);
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /^Save PNG/ }).click();
  await download;
  await page.getByRole("link", { name: "PixelSynth home" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(question(page)).toBeHidden();
});

test("a link opened in a new tab asks nothing", async ({ page, context }) => {
  await page.goto("/editor");
  await openOwnImage(page);
  const opened = context.waitForEvent("page");
  await page
    .getByRole("link", { name: "PixelSynth home" })
    .click({ modifiers: ["ControlOrMeta"] });
  await opened;
  await expect(question(page)).toBeHidden();
  await expect(openImage(page)).toBeVisible();
});

test("the browser's Back asks before leaving the editor's pages", async ({
  page,
}) => {
  await page.goto("/");
  await openEditor(page).click();
  await expect(page).toHaveURL(/\/editor$/);
  await openOwnImage(page);

  await page.evaluate(() => history.back());
  await expect(question(page)).toBeVisible();
  await expect(page).toHaveURL(/\/editor$/);
  await question(page).getByRole("button", { name: "Stay" }).click();
  await expect(question(page)).toBeHidden();
  await expect(openImage(page)).toBeVisible();

  // Between the studio's pages, Back asks nothing and keeps the image.
  await place(page, "Palettes").click();
  await expect(page).toHaveURL(/\/palettes$/);
  await page.evaluate(() => history.back());
  await expect(page).toHaveURL(/\/editor$/);
  await expect(question(page)).toBeHidden();
  await expect(openImage(page)).toBeVisible();

  await page.evaluate(() => history.back());
  await question(page).getByRole("button", { name: "Leave" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

const colorMode = (page: Page, name: string) =>
  page
    .getByRole("group", { name: "Color mode" })
    .getByRole("button", { name, exact: true });

test("going back to a settings link keeps what changed since", async ({
  page,
}) => {
  const algorithm = page.getByRole("combobox", { name: "Algorithm" });
  await page.goto("/editor?sample=1&algorithm=atkinson&palette=nes");
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(algorithm).toContainText("Atkinson");

  await algorithm.click();
  await page.getByRole("option", { name: "Bayer 8×8" }).click();
  await colorMode(page, "1-bit").click();
  await place(page, "Algorithms").click();
  await expect(page).toHaveURL(/\/algorithms$/);

  // By the link in the bar, and by the browser's Back.
  await openEditor(page).click();
  await expect(page).toHaveURL(/\/editor$/);
  await expect(algorithm).toContainText("Bayer 8×8");
  await page.evaluate(() => history.go(-2));
  await expect(page).toHaveURL(/algorithm=atkinson/);
  await expect(algorithm).toContainText("Bayer 8×8");
  await expect(colorMode(page, "1-bit")).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // A new link applies, and the same one again after a reload, which starts
  // from nothing.
  await page.reload();
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(algorithm).toContainText("Atkinson");
  await place(page, "Algorithms").click();
  await page.locator('a[href="/algorithms/stucki"]').first().click();
  await page.getByRole("link", { name: "Open this one" }).first().click();
  await expect(algorithm).toContainText("Stucki");
});
