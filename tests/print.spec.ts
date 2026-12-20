import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// What the editor makes for print: a file per ink and exports that carry a
// physical size.

const live = (page: Page) => page.locator('[aria-live="polite"]');

async function openSample(page: Page, query = "") {
  await page.goto(`/editor?sample=1${query}`);
  await expect(live(page)).toContainText("Rendered image is ready");
}

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

/** The names of the files in a ZIP, from its central directory. */
function zipNames(zip: Buffer) {
  const end = zip.length - 22;
  expect(zip.readUInt32LE(end)).toBe(0x06054b50);
  let at = zip.readUInt32LE(end + 16);
  return Array.from({ length: zip.readUInt16LE(end + 10) }, () => {
    const length = zip.readUInt16LE(at + 28);
    const name = zip.toString("utf8", at + 46, at + 46 + length);
    at += 46 + length;
    return name;
  });
}

/** A PNG's chunks by type (the last of each). */
function pngChunks(png: Buffer) {
  const chunks = new Map<string, Buffer>();
  for (let at = 8; at < png.length; ) {
    const length = png.readUInt32BE(at);
    chunks.set(
      png.toString("ascii", at + 4, at + 8),
      png.subarray(at + 8, at + 8 + length),
    );
    at += 12 + length;
  }
  return chunks;
}

test("plates save as a ZIP with a PNG per ink", async ({ page }) => {
  await openSample(page, "&algorithm=halftone");
  await page.getByRole("button", { name: "CMYK", exact: true }).click();
  await expect(live(page)).toContainText("Rendered image is ready");

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Save image" });
  await dialog.getByRole("button", { name: "Plates", exact: true }).click();
  await expect(
    dialog.getByRole("list", { name: "Plates" }).getByRole("listitem"),
  ).toHaveText(["Cyan", "Magenta", "Yellow", "Black"]);
  // Only a PNG copies.
  await expect(dialog.getByRole("button", { name: "Copy" })).toHaveCount(0);

  await dialog.getByRole("button", { name: /^1x,/ }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save plates" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe(
    "synthwave-sunset-halftone-cmyk-plates.zip",
  );
  expect(zipNames(readFileSync(await file.path()))).toEqual([
    "synthwave-sunset-halftone-cmyk-composite.png",
    "synthwave-sunset-halftone-cmyk-1-cyan-00aeef.png",
    "synthwave-sunset-halftone-cmyk-2-magenta-ec008c.png",
    "synthwave-sunset-halftone-cmyk-3-yellow-fff200.png",
    "synthwave-sunset-halftone-cmyk-4-black-231f20.png",
  ]);
});

test("a palette's plates leave the lightest color to the paper, or not", async ({
  page,
}) => {
  await openSample(page, "&palette=gameboy");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Save image" });
  await dialog.getByRole("button", { name: "Plates", exact: true }).click();
  const plates = dialog.getByRole("list", { name: "Plates" });
  await expect(plates.getByRole("listitem")).toHaveText([
    "#0f380f",
    "#306230",
    "#8bac0f",
  ]);
  await dialog
    .getByRole("checkbox", { name: /A plate for the lightest color too/ })
    .click();
  await expect(plates.getByRole("listitem")).toHaveCount(4);

  // A typed name names the ZIP and the files in it.
  await dialog.getByRole("textbox", { name: /File name/ }).fill("Shirt");
  await dialog.getByRole("button", { name: "Ink color" }).click();
  await dialog.getByRole("button", { name: /^1x,/ }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save plates" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("Shirt.zip");
  const names = zipNames(readFileSync(await file.path()));
  expect(names).toHaveLength(5);
  expect(names[4]).toBe("Shirt-4-9bbc0f.png");
});

test("a print size gives exports their density", async ({ page }) => {
  await openSample(page);
  await page.getByRole("checkbox", { name: "Print size" }).click();
  const width = page.getByRole("spinbutton", { name: "Width" });
  await page.getByRole("button", { name: "in", exact: true }).click();
  await width.fill("10");
  await width.press("Enter");
  // The sample is 1800 × 1200: at 10 inches, 180 pixels per inch.
  await expect(
    page.getByText("10 × 6.67 in · one pixel is 0.14 mm"),
  ).toBeVisible();
  await expect(page.getByText(/may not hold/)).toBeVisible();
  // Units convert the width.
  await page.getByRole("button", { name: "mm", exact: true }).click();
  await expect(width).toHaveValue("254");

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Save image" });
  const sizes = dialog.getByRole("group", { name: "Size" });
  await expect(sizes.getByRole("button")).toHaveCount(4);
  await expect(
    sizes.getByRole("button", {
      name: "2x, 3600 by 2400 pixels, 360 dots per inch, suggested",
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByText(/Opens at 254 × 169 mm/)).toBeVisible();

  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save PNG" }).click();
  const chunks = pngChunks(readFileSync(await (await download).path()));
  const density = chunks.get("pHYs")!;
  // 3600 pixels across 254 mm, per meter, on both axes.
  expect(density.readUInt32BE(0)).toBe(14173);
  expect(density.readUInt32BE(4)).toBe(14173);
  expect(density[8]).toBe(1);

  // Under 300 DPI the dialog says so.
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await sizes.getByRole("button", { name: /^1x,/ }).click();
  await expect(dialog.getByText(/Under 300 DPI/)).toBeVisible();
});

test("without a print size a PNG carries no density", async ({ page }) => {
  await openSample(page);
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Save image" });
  await dialog.getByRole("button", { name: /^1x,/ }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save PNG" }).click();
  const chunks = pngChunks(readFileSync(await (await download).path()));
  expect(chunks.has("pHYs")).toBe(false);
});

test("a screen's ruling reads in lines per inch at the print size", async ({
  page,
}) => {
  await openSample(page, "&algorithm=halftone");
  await page.getByRole("checkbox", { name: "Print size" }).click();
  await page.getByRole("button", { name: "in", exact: true }).click();
  const width = page.getByRole("spinbutton", { name: "Width" });
  await width.fill("10");
  await width.press("Enter");
  // 180 pixels per inch, cells 8 pixels apart.
  await expect(page.getByText("22.5 LPI at 10 in wide")).toBeVisible();
});

test("the print controls and the plates dialog have no axe violations", async ({
  page,
}) => {
  // Popovers appear at rest, so contrast is measured on their final colors.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSample(page, "&palette=pico8");
  await page.getByRole("checkbox", { name: "Print size" }).click();
  await expectNoAccessibilityViolations(page);

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Save image" });
  await dialog.getByRole("button", { name: "Plates", exact: true }).click();
  await expect(dialog.getByRole("list", { name: "Plates" })).toBeVisible();
  await expectNoAccessibilityViolations(page);
});
