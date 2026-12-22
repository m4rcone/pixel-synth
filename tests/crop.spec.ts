import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { decodeGif } from "../src/lib/editor/gif/decode";
import type { Rgb } from "../src/lib/editor/pixels";
import { gifFile, imageFile } from "./helpers";

// A crop is checked by what it leaves: the pixels on the canvas, of the
// result and of the original beside it, and those of the file saved.

const live = (page: Page) => page.locator('[aria-live="polite"]').first();
const pill = (page: Page) => page.getByRole("button", { name: /^Image menu/ });
const tool = (page: Page) =>
  page.getByRole("dialog", { name: "Crop and rotate" });
const frame = (page: Page) =>
  tool(page).getByRole("application", { name: /^Frame/ });
const press = (page: Page, name: string) =>
  tool(page).getByRole("button", { name, exact: true }).click();
/** The size and the place of the part in the frame, as the tool says them. */
const readout = (page: Page) => tool(page).locator('[aria-live="polite"]');

/** Colors of PICO-8, which come out of a render as they went in. */
const COLORS: Record<string, Rgb> = {
  R: [255, 0, 77],
  G: [0, 228, 54],
  B: [41, 173, 255],
  Y: [255, 236, 39],
};
/** Red and green over blue and yellow, 120 × 80: no two turns look alike. */
const quarters = (x: number, y: number) =>
  COLORS[y < 40 ? (x < 60 ? "R" : "G") : x < 60 ? "B" : "Y"];
const LOOK = "palette=pico8";

async function openQuarters(page: Page) {
  await page.goto(`/editor?${LOOK}`);
  await page.waitForLoadState("networkidle");
  await page
    .locator("#image-upload")
    .setInputFiles(await imageFile("quarters.png", 120, 80, quarters));
  await expect(live(page)).toContainText("Rendered image is ready");
}

async function openTool(page: Page) {
  await pill(page).click();
  await page.getByRole("button", { name: "Crop and rotate…" }).click();
  await expect(frame(page)).toBeFocused();
}

/**
 * The colors at the middle of an image's four quarters, "RG BY" for one as
 * it came: of the editor's canvas, or of a PNG.
 */
function readQuarters(page: Page, png?: Buffer) {
  return page.evaluate(
    async ({ png, colors }) => {
      let canvas = document.querySelector<HTMLCanvasElement>(
        "#editor-canvas canvas",
      )!;
      if (png) {
        const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
        const bitmap = await createImageBitmap(new Blob([bytes]));
        canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
      }
      const { width, height } = canvas;
      const { data } = canvas
        .getContext("2d")!
        .getImageData(0, 0, width, height);
      // Around the image, the canvas is clear.
      let [left, top, right, bottom] = [width, height, 0, 0];
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] === 0) continue;
        const x = ((i - 3) / 4) % width;
        const y = Math.floor((i - 3) / 4 / width);
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x + 1);
        bottom = Math.max(bottom, y + 1);
      }
      const at = (across: number, down: number) => {
        const x = Math.floor(left + (right - left) * across);
        const y = Math.floor(top + (bottom - top) * down);
        const i = (y * width + x) * 4;
        const color = [data[i], data[i + 1], data[i + 2]].join();
        return colors.find(([, rgb]) => rgb.join() === color)?.[0] ?? "?";
      };
      const rows = [0.25, 0.75].map((down) => at(0.25, down) + at(0.75, down));
      return {
        look: rows.join(" "),
        shape: (right - left) / (bottom - top),
        size: png ? [width, height] : null,
      };
    },
    { png: png?.toString("base64"), colors: Object.entries(COLORS) },
  );
}

/** The file Export saves at its own size. */
async function save(page: Page, name = "Save PNG") {
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  const format = { "Save GIF": "Animated GIF", "Save SVG": "SVG" }[name];
  if (format) {
    await dialog.getByRole("button", { name: format, exact: true }).click();
  }
  if (format !== "SVG") {
    await dialog.getByRole("button", { name: /^1x,/ }).click();
  }
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name }).click();
  const file = readFileSync(await (await download).path());
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  return file;
}

/** Waits for the image to look so, as result and as original. */
async function expectQuarters(page: Page, look: string, shape: number) {
  for (const view of ["Original", "Result"]) {
    await page.getByRole("button", { name: view, exact: true }).click();
    await expect
      .poll(async () => (await readQuarters(page)).look, view)
      .toBe(look);
    expect((await readQuarters(page)).shape).toBeCloseTo(shape, 1);
  }
}

/** Drags from a point of the frame, given as shares of its size. */
async function dragFrame(
  page: Page,
  from: [number, number],
  by: [number, number],
) {
  const box = (await frame(page).boundingBox())!;
  const x = box.x + box.width * from[0];
  const y = box.y + box.height * from[1];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + (box.width * by[0]) / 2, y);
  await page.mouse.move(x + box.width * by[0], y + box.height * by[1]);
  await page.mouse.up();
}

test("a crop leaves the part in the frame, on the canvas and in the file", async ({
  page,
}) => {
  await openQuarters(page);
  await openTool(page);
  await expect(readout(page)).toContainText("120 by 80");
  // From the bottom right corner: a quarter off its width, half its height.
  await dragFrame(page, [1, 1], [-0.25, -0.5]);
  await expect(readout(page)).toContainText("90 by 40");
  // By its middle, to the right edge and no farther.
  await dragFrame(page, [0.5, 0.5], [0.8, 0]);
  await expect(readout(page)).toContainText("30 from the left and 0 from");
  await press(page, "Apply");
  await expect(tool(page)).toHaveCount(0);

  await expect(pill(page)).toContainText("90 × 40");
  await expect(live(page)).toContainText("Rendered image is ready");
  // A third of red and two of green; the middles fall one on each.
  await expectQuarters(page, "RG RG", 90 / 40);
  const png = await save(page);
  expect(await readQuarters(page, png)).toMatchObject({
    look: "RG RG",
    size: [90, 40],
  });
  const svg = (await save(page, "Save SVG")).toString();
  expect(svg).toContain('viewBox="0 0 90 40"');
  // On the paper, red and green are left: no blue and no yellow.
  const fills = svg.match(/(?<=fill=")#\w+/g);
  expect(fills?.sort()).toEqual(["#00e436", "#ff004d", "#fff1e8"]);
});

test("turns and mirrors add up, each time from the image as opened", async ({
  page,
}) => {
  await openQuarters(page);
  let look = "RG BY";
  for (const [buttons, after, size] of [
    [["Rotate right"], "BR YG", [80, 120]],
    [["Flip horizontal"], "RB GY", [80, 120]],
    [["Rotate left"], "BY RG", [120, 80]],
    [["Flip vertical", "Rotate right", "Rotate right"], "YB GR", [120, 80]],
  ] as const) {
    await openTool(page);
    for (const name of buttons) await press(page, name);
    await expect(readout(page)).toContainText(size.join(" by "));
    // Nothing happens to the image until the crop is applied.
    expect((await readQuarters(page)).look).toBe(look);
    await press(page, "Apply");
    await expect(pill(page)).toContainText(size.join(" × "));
    await expectQuarters(page, after, size[0] / size[1]);
    expect(await readQuarters(page, await save(page))).toMatchObject({
      look: after,
      size: [...size],
    });
    look = after;
  }

  await openTool(page);
  await press(page, "Reset");
  await press(page, "Apply");
  await expectQuarters(page, "RG BY", 1.5);
});

test("the keyboard moves and resizes the frame, and applies it", async ({
  page,
}) => {
  await openQuarters(page);
  await pill(page).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Crop and rotate…" }).focus();
  await page.keyboard.press("Enter");
  await expect(frame(page)).toBeFocused();

  // A pixel at a time, in an image this small.
  for (let i = 0; i < 60; i++) await page.keyboard.press("Shift+ArrowLeft");
  await expect(readout(page)).toContainText("60 by 80");
  for (let i = 0; i < 70; i++) await page.keyboard.press("ArrowRight");
  await expect(readout(page)).toContainText("60 from the left and 0 from");
  await expect(frame(page)).toHaveAccessibleName("Frame, 60 by 80");
  await page.keyboard.press("Enter");
  await expect(tool(page)).toHaveCount(0);
  await expect(pill(page)).toBeFocused();
  await expect(live(page)).toContainText("60 by 80 pixels");
  await expectQuarters(page, "GG YY", 60 / 80);

  // Escape leaves the image as it was.
  await openTool(page);
  await expect(readout(page)).toContainText("60 by 80");
  await page.keyboard.press("Shift+ArrowUp");
  await expect(readout(page)).toContainText("60 by 79");
  await page.keyboard.press("Escape");
  await expect(tool(page)).toHaveCount(0);
  await expect(pill(page)).toBeFocused();
  await expect(pill(page)).toContainText("60 × 80");
  // And its shortcuts stay behind the window.
  await openTool(page);
  await page.keyboard.press("ControlOrMeta+z");
  await press(page, "Cancel");
  await expect(pill(page)).toContainText("60 × 80");
});

test("the frame keeps the proportions chosen, and turns with the image", async ({
  page,
}) => {
  await openQuarters(page);
  await openTool(page);
  const proportions = tool(page).getByRole("combobox", { name: "Proportions" });
  const choose = async (name: string) => {
    await proportions.click();
    await page.getByRole("option", { name, exact: true }).click();
    await expect(proportions).toHaveText(name);
  };
  await choose("1:1");
  await expect(readout(page)).toContainText("80 by 80");
  await dragFrame(page, [0, 0], [0.5, 0.5]);
  await expect(readout(page)).toContainText("40 by 40");
  await dragFrame(page, [1, 0.5], [0.5, 0]);
  await expect(readout(page)).toContainText("60 by 60");

  await choose("16:9");
  await expect(readout(page)).toContainText("120 by 68");
  await press(page, "Rotate right");
  await expect(proportions).toHaveText("9:16");
  await expect(readout(page)).toContainText("68 by 120");
  await choose("Original");
  await expect(readout(page)).toContainText("80 by 120");
  await choose("Free");
  await dragFrame(page, [1, 0.5], [-0.5, 0]);
  await expect(readout(page)).toContainText("40 by 120");
  await press(page, "Reset");
  await expect(proportions).toHaveText("Free");
  await expect(readout(page)).toContainText("120 by 80");
});

test("a crop is a step to undo, and can be opened again as it was", async ({
  page,
}) => {
  await openQuarters(page);
  await openTool(page);
  await press(page, "Rotate right");
  await dragFrame(page, [1, 1], [-0.5, -0.25]);
  await expect(readout(page)).toContainText("40 by 90");
  await press(page, "Apply");
  await expectQuarters(page, "BB YY", 40 / 90);

  // A change after it is a step of its own.
  await page.getByRole("button", { name: "Game Boy", exact: true }).click();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(pill(page)).toContainText("40 × 90");
  await expectQuarters(page, "BB YY", 40 / 90);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(pill(page)).toContainText("120 × 80");
  await expect(live(page)).toContainText("The image is now 120 by 80 pixels");
  await expectQuarters(page, "RG BY", 1.5);
  await openTool(page);
  await expect(readout(page)).toContainText("120 by 80");
  await expect(
    tool(page).getByRole("button", { name: "Reset" }),
  ).toHaveAttribute("aria-disabled", "true");
  await press(page, "Cancel");

  await page.getByRole("button", { name: "Redo" }).click();
  await expectQuarters(page, "BB YY", 40 / 90);
  // All of the image is there, turned, with the frame where it was.
  await openTool(page);
  await expect(readout(page)).toContainText("40 by 90");
  await dragFrame(page, [1, 0.5], [1, 0]);
  await expect(readout(page)).toContainText("80 by 90");
  await press(page, "Apply");
  await expectQuarters(page, "BR YG", 80 / 90);
});

test("a crop goes with its image, and comes back with it", async ({ page }) => {
  await openQuarters(page);
  await openTool(page);
  await press(page, "Rotate left");
  await press(page, "Apply");
  await expectQuarters(page, "GY RB", 80 / 120);

  await page
    .locator("#image-replace")
    .setInputFiles(await imageFile("wide.png", 100, 50, () => COLORS.B));
  await expect(pill(page)).toContainText("wide.png");
  await expect(pill(page)).toContainText("100 × 50");
  await expectQuarters(page, "BB BB", 2);
  // No step of the image before is left to undo.
  await expect(
    page.getByRole("button", { name: "Undo" }).first(),
  ).toBeVisible();
  await page.getByRole("status").getByRole("button", { name: "Undo" }).click();
  await expect(pill(page)).toContainText("quarters.png");
  await expect(pill(page)).toContainText("80 × 120");
  await expectQuarters(page, "GY RB", 80 / 120);
});

test("a work that opens over the tool closes it, and its Undo brings back all of it", async ({
  page,
}) => {
  await openQuarters(page);
  await openTool(page);
  await press(page, "Rotate right");
  await press(page, "Apply");
  await expectQuarters(page, "BR YG", 80 / 120);

  // A slow one: the image before it is still there to crop.
  let send = () => {};
  const held = new Promise<void>((resolve) => (send = resolve));
  await page.route("**/gallery/originals/**", async (route) => {
    await held;
    await route.continue();
  });
  await page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: "Gallery" })
    .click();
  await page.getByRole("link", { name: "The Great Wave", exact: true }).click();
  await page.getByRole("link", { name: "Open in the editor" }).click();
  await expect(page).toHaveURL(/\/editor/);
  await expect(live(page)).toContainText("Opening image.");
  await openTool(page);
  await expect(readout(page)).toContainText("80 by 120");
  send();
  await expect(tool(page)).toHaveCount(0);
  await expect(pill(page)).toContainText("the-great-wave.jpg");
  const algorithm = page.getByRole("combobox", { name: "Algorithm" });
  await expect(algorithm).toHaveText("Halftone");

  // The work cropped, its Undo still means the image and its settings.
  await openTool(page);
  await press(page, "Rotate right");
  await press(page, "Apply");
  await expect(tool(page)).toHaveCount(0);
  await page.getByRole("status").getByRole("button", { name: "Undo" }).click();
  await expect(pill(page)).toContainText("quarters.png");
  await expect(algorithm).toHaveText("Floyd–Steinberg");
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "PICO-8",
  );
  await expectQuarters(page, "BR YG", 80 / 120);
  await expect(tool(page)).toHaveCount(0);
});

test("a crop of an animation is one of every frame", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // A bar goes from left to right over the quarters.
  const gif = gifFile("bar.gif", 120, 80, 3, (x, y, n) =>
    x >= n * 40 && x < n * 40 + 8 ? [0, 0, 0] : quarters(x, y),
  );
  await page.goto(`/editor?${LOOK}`);
  await page.waitForLoadState("networkidle");
  await page.locator("#image-upload").setInputFiles(gif);
  await expect(live(page)).toContainText("Animation ready.");
  await openTool(page);
  await press(page, "Rotate right");
  // The top half of the image as turned: the left one as it came.
  await dragFrame(page, [0.5, 1], [0, -0.5]);
  await expect(readout(page)).toContainText("80 by 60");
  await press(page, "Apply");
  await expect(live(page)).toContainText("Animation ready.");

  const saved = decodeGif(new Uint8Array(await save(page, "Save GIF")));
  expect([saved.width, saved.height, saved.frames.length]).toEqual([80, 60, 3]);
  saved.frames.forEach(({ data }, n) => {
    for (let y = 0; y < 60; y++) {
      for (let x = 0; x < 80; x++) {
        // Turned clockwise, the image's columns are rows, bottom first.
        const bar = y >= n * 40 && y < n * 40 + 8;
        const expected = bar ? [0, 0, 0] : quarters(y, 79 - x);
        const i = (y * 80 + x) * 4;
        expect([...data.subarray(i, i + 3)], `${n}: ${x}, ${y}`).toEqual(
          expected,
        );
      }
    }
  });
});

test("an animation waits behind the window, on the frame it shows", async ({
  page,
}) => {
  await page.goto("/editor?sample=animated");
  await expect(live(page)).toContainText("Animation ready.");
  const counter = page.getByText(/^Frame \d+ of \d+$/);
  const pause = page.getByRole("button", { name: "Pause animation" });
  await expect(pause).toBeVisible();
  await openTool(page);
  const shown = (await counter.textContent())!;
  await page.waitForTimeout(500);
  await expect(counter).toHaveText(shown);
  await press(page, "Rotate right");
  await press(page, "Apply");
  await expect(pause).toBeVisible();
  await expect(counter).not.toHaveText(shown);

  // One that was paused stays so.
  await pause.click();
  await openTool(page);
  await press(page, "Cancel");
  await expect(tool(page)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Play animation" }),
  ).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    deviceScaleFactor: 2,
  });

  test("a finger crops, with every control in reach", async ({ page }) => {
    await openQuarters(page);
    await openTool(page);
    const window = { width: 320, height: 568 };
    for (const control of await tool(page)
      .locator("button, [role=combobox]")
      .all()) {
      const box = (await control.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(window.width);
      expect(box.y + box.height).toBeLessThanOrEqual(window.height);
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(32);
    }

    // The corner takes a finger that lands a little off it, and the page
    // doesn't scroll under the drag.
    const box = (await frame(page).boundingBox())!;
    const corner = { x: box.x + box.width + 12, y: box.y + box.height + 12 };
    const session = await page.context().newCDPSession(page);
    const touch = (type: string, share?: number) =>
      session.send("Input.dispatchTouchEvent", {
        type: type as "touchStart",
        touchPoints:
          share === undefined
            ? []
            : [
                {
                  x: corner.x - (box.width / 2) * share,
                  y: corner.y - (box.height / 2) * share,
                },
              ],
      });
    await touch("touchStart", 0);
    for (let step = 1; step <= 5; step++) await touch("touchMove", step / 5);
    await touch("touchEnd");
    await expect(readout(page)).toContainText("60 by 40");
    await press(page, "Apply");
    await expectQuarters(page, "RR RR", 1.5);
  });
});
