import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { canvasColors, imageFile, WHOLE_IMAGE } from "./helpers";

// The editor's main path, run in every engine the config lists: Chromium,
// desktop Safari's WebKit and an iPhone. The other specs cover the details
// in Chromium.

const live = (page: Page) => page.locator('[aria-live="polite"]');

/**
 * Shows a section of the control panel: on a phone it sits behind a tab
 * (from lg every section shows and the tabs hide).
 */
async function showSection(page: Page, name: string) {
  const tab = page.getByRole("tab", { name });
  if (await tab.isVisible()) await tab.click();
}

/**
 * Clicks a control of the panel. On a phone the canvas sticks to the top:
 * the control is scrolled just below the canvas first.
 */
async function clickControl(control: Locator) {
  await control.evaluate((element: HTMLElement) => {
    const workspace = document.querySelector<HTMLElement>(
      '[aria-label="Image editor workspace"]',
    );
    const sticky =
      !!workspace && getComputedStyle(workspace).position === "sticky";
    element.style.scrollMarginTop = `${(sticky ? workspace.offsetHeight : 0) + 24}px`;
    element.scrollIntoView({ block: "start" });
  });
  await control.click();
}

test("the home takes an image to the editor, in the look on its stage", async ({
  page,
}) => {
  await page.goto("/");
  const stage = page.getByRole("region", { name: /^Turn any image into/ });
  const press = (name: RegExp) =>
    stage.locator("label").filter({ hasText: name }).click();
  await press(/^Pixels$/);
  await press(/^Game Boy$/);
  // The engine draws the palette on the page.
  await expect(stage.locator("canvas")).toBeVisible();

  await stage
    .getByLabel("Choose an image")
    .setInputFiles(
      await imageFile("ramp.png", 480, 320, (x) => [x / 2, x / 2, x / 2]),
    );
  await expect(page).toHaveURL(/\/editor\?s=[\w-]+$/);
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect
    .poll(async () => (await canvasColors(page)).sort())
    .toEqual(["#0f380f", "#306230", "#8bac0f", "#9bbc0f"]);
});

test("a still image renders, takes a palette and saves a PNG", async ({
  page,
}) => {
  await page.goto("/editor?sample=1");
  await expect(live(page)).toContainText("Rendered image is ready");

  await showSection(page, "Color");
  await clickControl(
    page.getByRole("button", { name: "Palette", exact: true }),
  );
  await clickControl(page.getByRole("combobox", { name: "Palette" }));
  await page.getByRole("option", { name: "Game Boy", exact: true }).click();
  await expect(page.getByText("4 colors")).toBeVisible();
  await expect(live(page)).toContainText("Rendered image is ready");

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  const asProcessed = dialog.getByRole("button", { name: /^1x,/ });
  await asProcessed.click();
  const size = await asProcessed.getAttribute("aria-label");
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save PNG" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe(
    "synthwave-sunset-floyd-steinberg-gameboy.png",
  );
  // A 4-color indexed PNG, at the size the sample opens at on this screen.
  const png = readFileSync(await file.path());
  expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)];
  expect(size).toContain(`${width} by ${height} pixels`);
  expect(width / height).toBeCloseTo(1.5, 1);
  expect(png[25]).toBe(3);
});

test("a crop turns the image and leaves the part in the frame", async ({
  page,
}) => {
  await page.goto(`/editor?palette=pico8&${WHOLE_IMAGE}`);
  await page.waitForLoadState("networkidle");
  // Red over blue, in colors of the palette: the render changes nothing.
  await page
    .getByLabel(/drop an image/i)
    .setInputFiles(
      await imageFile("halves.png", 120, 80, (_, y) =>
        y < 40 ? [255, 0, 77] : [41, 173, 255],
      ),
    );
  await expect(live(page)).toContainText("Rendered image is ready");
  await page.getByRole("button", { name: /^Image menu/ }).click();
  await page.getByRole("button", { name: "Crop and rotate…" }).click();
  const tool = page.getByRole("dialog", { name: "Crop and rotate" });
  const frame = tool.getByRole("application", { name: /^Frame/ });
  await expect(frame).toBeFocused();
  // Blue left of red, then the left half of it.
  await tool.getByRole("button", { name: "Rotate right" }).click();
  await expect(frame).toHaveAccessibleName("Frame, 80 by 120");
  const box = (await frame.boundingBox())!;
  const right = { x: box.x + box.width, y: box.y + box.height / 2 };
  await page.mouse.move(right.x, right.y);
  await page.mouse.down();
  await page.mouse.move(right.x - box.width / 4, right.y);
  await page.mouse.move(right.x - box.width / 2, right.y);
  await page.mouse.up();
  await expect(frame).toHaveAccessibleName("Frame, 40 by 120");
  await tool.getByRole("button", { name: "Apply" }).click();
  await expect(tool).toHaveCount(0);

  for (const view of ["Original", "Result"]) {
    await page.getByRole("button", { name: view, exact: true }).click();
    await expect.poll(() => canvasColors(page), view).toEqual(["#29adff"]);
  }
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await expect(
    page
      .getByRole("dialog", { name: "Export" })
      .getByRole("button", { name: "1x, 40 by 120 pixels" }),
  ).toBeVisible();
});

test("an animated GIF renders every frame and saves a GIF", async ({
  page,
}) => {
  await page.goto("/editor?sample=animated");
  await expect(live(page)).toContainText("Animation ready.", {
    timeout: 30_000,
  });
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: "Animated GIF" }).click();
  await dialog.getByRole("button", { name: /^1x,/ }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save GIF" }).click();
  const gif = readFileSync(await (await download).path());
  expect(gif.toString("ascii", 0, 6)).toBe("GIF89a");
  // The size the animation was processed at.
  expect([gif.readUInt16LE(6), gif.readUInt16LE(8)]).toEqual([360, 240]);
});

test("a large photo taken sideways opens upright, scaled down", async ({
  page,
}) => {
  await page.goto(`/editor?${WHOLE_IMAGE}`);
  await page.waitForLoadState("networkidle");
  // A 3000 × 2400 JPEG tagged to be turned 90° clockwise (EXIF orientation
  // 6): 2400 × 3000 upright, 1600 × 2000 once scaled down.
  const bytes = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 3000;
    canvas.height = 2400;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#f00";
    ctx.fillRect(0, 0, 1500, 2400);
    ctx.fillStyle = "#00f";
    ctx.fillRect(1500, 0, 1500, 2400);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9),
    );
    const jpeg = new Uint8Array(await blob!.arrayBuffer());
    // APP1: "Exif", a big-endian TIFF header and one IFD entry, Orientation.
    const exif = [
      0xff, 0xe1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, 0x4d, 0x4d,
      0x00, 0x2a, 0x00, 0x00, 0x00, 0x08, 0x00, 0x01, 0x01, 0x12, 0x00, 0x03,
      0x00, 0x00, 0x00, 0x01, 0x00, 0x06, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    ];
    return [...jpeg.subarray(0, 2), ...exif, ...jpeg.subarray(2)];
  });
  await page.getByLabel(/drop an image/i).setInputFiles({
    name: "sideways.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from(bytes),
  });
  await expect(live(page)).toContainText("Rendered image is ready");

  await page.getByRole("button", { name: "Export", exact: true }).click();
  await expect(
    page
      .getByRole("dialog", { name: "Export" })
      .getByRole("button", { name: "1x, 1600 by 2000 pixels" }),
  ).toBeVisible();
});

test.describe("on a phone's dense screen", () => {
  // Three screen pixels to each CSS pixel, as phones have and as Chrome
  // shows a page when it stands in for one.
  test.use({ deviceScaleFactor: 3 });

  test("Fit shows the whole image, corner to corner", async ({ page }) => {
    const corners = ["#ff0000", "#00ff00", "#0000ff", "#ffff00"];
    const [width, height, side] = [600, 400, 40];
    await page.goto("/editor");
    await page.waitForLoadState("networkidle");
    await page.getByLabel(/drop an image/i).setInputFiles(
      await imageFile("corners.png", width, height, (x, y) => {
        const right = x >= width - side;
        const bottom = y >= height - side;
        if ((x >= side && !right) || (y >= side && !bottom)) {
          return [128, 128, 128];
        }
        if (bottom) return right ? [255, 255, 0] : [0, 0, 255];
        return right ? [0, 255, 0] : [255, 0, 0];
      }),
    );
    await expect(live(page)).toContainText("Rendered image is ready");
    await page.getByRole("button", { name: "Original", exact: true }).click();
    const inView = async () => {
      const colors = await canvasColors(page);
      return corners.filter((corner) => colors.includes(corner)).length;
    };
    await expect.poll(inView).toBe(4);

    // The bar has a Fit button of its own; on a phone it is in the menu.
    const readout = page.getByRole("button", { name: /^Zoom:/ });
    const menu = page.getByRole("dialog", { name: "Zoom" });
    await readout.click();
    await menu.getByRole("button", { name: /^8×/ }).click();
    await expect(menu).toHaveCount(0);
    await expect.poll(inView).toBeLessThan(4);
    const fit = page.getByRole("button", { name: "Fit", exact: true });
    if (await fit.isVisible()) {
      await fit.click();
    } else {
      await readout.click();
      await menu.getByRole("button", { name: /^Fit/ }).click();
    }
    await expect(readout).toContainText("Fit");
    await expect.poll(inView).toBe(4);
  });
});
