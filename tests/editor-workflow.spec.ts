import {
  expect,
  test,
  type FileChooser,
  type Locator,
  type Page,
} from "@playwright/test";
import { readFileSync } from "node:fs";
import { canvasColors, canvasPrint, dropFile, imageFile } from "./helpers";

// 4×4 RGB gradient
const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAANklEQVR4nGNgYGCwsbGpqKjYsmULg4iISEBAQE9Pz4kTJxg0NDRSUlIWLFhw584dhJoPHz4AAOIjFoHzOnRsAAAAAElFTkSuQmCC";
const SPHERE = "tests/fixtures/sphere-250.png";

const live = (page: Page) => page.locator('[aria-live="polite"]');

async function openSample(page: Page) {
  await page.goto("/editor?sample=1");
  await expect(live(page)).toContainText("Rendered image is ready");
}

/** Cmd/Ctrl+O, pressed until the page has hydrated and opens a chooser. */
async function pressOpen(page: Page) {
  let chooser: FileChooser | undefined;
  await expect(async () => {
    const opened = page.waitForEvent("filechooser", { timeout: 1000 });
    await page.keyboard.press("ControlOrMeta+o");
    chooser = await opened;
  }).toPass();
  return chooser!;
}

const diffusion = (page: Page) =>
  page.getByRole("slider", { name: "Error diffusion" });

/**
 * Pastes a 4×4 PNG named `name` where the focus is; whether the editor took
 * it (a text field keeps its own pastes).
 */
function pasteImage(page: Page, name: string) {
  return page.evaluate(
    ([base64, name]) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const data = new DataTransfer();
      data.items.add(new File([bytes], name, { type: "image/png" }));
      return !(document.activeElement ?? window).dispatchEvent(
        new ClipboardEvent("paste", {
          clipboardData: data,
          bubbles: true,
          cancelable: true,
        }),
      );
    },
    [PNG_BASE64, name] as const,
  );
}

test("settings changes undo and redo, from the keyboard and the panel", async ({
  page,
}) => {
  await openSample(page);
  const undo = page.getByRole("button", { name: "Undo" });
  const redo = page.getByRole("button", { name: "Redo" });
  await expect(undo).toHaveAttribute("aria-disabled", "true");

  await diffusion(page).focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "0.98");
  await expect(undo).toHaveAttribute("aria-disabled", "false");

  // Each committed step comes back on its own.
  await page.keyboard.press("ControlOrMeta+z");
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "0.99");
  await expect(live(page)).toContainText("Undone.");
  await undo.click();
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "1");
  // Still focusable at the start, so focus stays on it.
  await expect(undo).toHaveAttribute("aria-disabled", "true");
  await expect(undo).toBeFocused();

  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "0.99");
  // Windows' own key for it.
  await page.keyboard.press("ControlOrMeta+z");
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "1");
  await page.keyboard.press("Control+y");
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "0.99");
  await expect(live(page)).toContainText("Redone.");
  await redo.click();
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "0.98");
  await expect(redo).toHaveAttribute("aria-disabled", "true");
  // The undone render is current again: it can be saved.
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await expect(
    page
      .getByRole("dialog", { name: "Export" })
      .getByRole("button", { name: "Save PNG" }),
  ).toBeEnabled();
});

test("Reset acts at once and offers Undo", async ({ page }) => {
  await openSample(page);
  const reset = page.getByRole("button", { name: "Reset", exact: true });
  const toast = page.getByRole("status").filter({ hasText: "reset" });
  // It stands beside undo and redo, and like them it waits for its turn.
  await expect(
    page.getByRole("banner").getByRole("button", { name: "Reset" }),
  ).toBeVisible();
  await expect(reset).toHaveAttribute("aria-disabled", "true");
  await reset.focus();
  await page.keyboard.press("Enter");
  await expect(toast).toHaveCount(0);

  await diffusion(page).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "0.99");
  await expect(reset).toHaveAttribute("aria-disabled", "false");
  await reset.focus();
  await page.keyboard.press("Enter");
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "1");
  await expect(toast).toContainText("Adjustments reset.");
  // Done, it has nothing left to reset, and keeps the focus.
  await expect(reset).toHaveAttribute("aria-disabled", "true");
  await expect(reset).toBeFocused();
  await toast.getByRole("button", { name: "Undo" }).click();
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "0.99");
  await expect(toast).toBeHidden();
  await expect(reset).toHaveAttribute("aria-disabled", "false");
});

for (const { path, ready, exported } of [
  { path: "/editor", ready: "Rendered image is ready", exported: "Export" },
  // Its words are longer, and three links of the menu say they lead to
  // English.
  {
    path: "/pt-br/editor",
    ready: "A imagem está pronta",
    exported: "Exportar",
  },
]) {
  test(`the top bar's tools fit side by side on every screen: ${path}`, async ({
    page,
  }) => {
    await page.goto(path);
    await page
      .locator("#image-upload")
      .setInputFiles(
        await imageFile(`${"long-".repeat(12)}name.png`, 40, 30, () => [
          9, 9, 9,
        ]),
      );
    await expect(live(page)).toContainText(ready);
    const tools = page.getByRole("banner").locator("a:visible, button:visible");
    for (const width of [
      320, 360, 375, 390, 412, 639, 640, 768, 820, 1023, 1024, 1152, 1279, 1280,
      1366, 1440, 1536, 1920,
    ]) {
      await page.setViewportSize({ width, height: 800 });
      const boxes = await tools.evaluateAll((elements) =>
        elements
          .map((element) => {
            const { left, right } = element.getBoundingClientRect();
            return {
              name: element.getAttribute("aria-label") ?? element.textContent!,
              left,
              right,
            };
          })
          .sort((a, b) => a.left - b.left),
      );
      expect(boxes.length, `${width} px`).toBeGreaterThan(7);
      expect(boxes[0].left, `${width} px`).toBeGreaterThanOrEqual(0);
      expect(boxes.at(-1)!.right, `${width} px`).toBeLessThanOrEqual(width);
      for (const [index, box] of boxes.slice(1).entries()) {
        const before = boxes[index];
        expect(
          box.left - before.right,
          `${width} px: ${before.name}, then ${box.name}`,
        ).toBeGreaterThanOrEqual(0);
      }
      // Each word in its own room: nothing cut, nothing on two lines.
      const cut = await page
        .getByRole("banner")
        .getByRole("navigation")
        .getByRole("link")
        .evaluateAll((links) =>
          links
            .filter((link) => link.getClientRects().length > 1)
            .map((link) => link.textContent),
        );
      expect(cut, `${width} px`).toEqual([]);
    }
    // With no room for its label, Export keeps its name.
    await page.setViewportSize({ width: 320, height: 640 });
    await page.getByRole("button", { name: exported, exact: true }).click();
    await expect(page.getByRole("dialog", { name: exported })).toBeVisible();
  });
}

test("Cmd/Ctrl+S opens the save dialog, and saves from it", async ({
  page,
}) => {
  await openSample(page);
  await page.keyboard.press("ControlOrMeta+s");
  const dialog = page.getByRole("dialog", { name: "Export" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /^1x,/ }).click();
  const download = page.waitForEvent("download");
  await page.keyboard.press("ControlOrMeta+s");
  // Named after the image it came from.
  expect((await download).suggestedFilename()).toBe(
    "whale-floyd-steinberg.png",
  );
});

test("Cmd/Ctrl+O opens an image, and replaces a loaded one", async ({
  page,
}) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  await (await pressOpen(page)).setFiles(SPHERE);
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("250");

  // Settings stay with the next image.
  await diffusion(page).focus();
  await page.keyboard.press("ArrowLeft");
  await (
    await pressOpen(page)
  ).setFiles({
    name: "gradient.png",
    mimeType: "image/png",
    buffer: Buffer.from(PNG_BASE64, "base64"),
  });
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("4");
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "0.99");
});

test("a pasted or dropped image replaces the loaded one, keeping the settings", async ({
  page,
}) => {
  await openSample(page);
  await diffusion(page).focus();
  await page.keyboard.press("ArrowLeft");

  await pasteImage(page, "pasted.png");
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("4");
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "0.99");

  // Dropped over the canvas: it shows where the drop goes first.
  const canvas = page.getByRole("application");
  const dataTransfer = await page.evaluateHandle(async () => {
    const response = await fetch("/samples/whale.jpg");
    const data = new DataTransfer();
    data.items.add(
      new File([await response.blob()], "dropped.jpg", { type: "image/jpeg" }),
    );
    return data;
  });
  await canvas.dispatchEvent("dragenter", { dataTransfer });
  await expect(
    page.getByText("Drop to replace the image. The settings stay."),
  ).toBeVisible();
  await canvas.dispatchEvent("drop", { dataTransfer });
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("840");
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "0.99");
});

test("a file dropped beside the canvas opens here, not in the browser", async ({
  page,
  context,
}) => {
  await openSample(page);
  const size = page.getByRole("spinbutton", { name: "Output size" });
  const panel = page.getByRole("region", { name: "Control panel" });
  await dropFile(page, SPHERE, panel);
  await expect(size).toHaveValue("250");
  const bar = page.getByRole("banner");
  await dropFile(page, "public/icons/icon-192.png", bar);
  await expect(size).toHaveValue("192");
  expect(context.pages()).toHaveLength(1);

  // While it is over the page, whatever is under it, the canvas says so.
  const hint = page.getByText("Drop to replace the image. The settings stay.");
  const dataTransfer = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    data.items.add(new File(["-"], "dragged.png", { type: "image/png" }));
    return data;
  });
  const settle = () =>
    page.evaluate(() => new Promise((done) => setTimeout(done, 100)));
  await bar.dispatchEvent("dragenter", { dataTransfer });
  await expect(hint).toBeVisible();
  await panel.dispatchEvent("dragenter", { dataTransfer });
  await bar.dispatchEvent("dragleave", { dataTransfer });
  await settle();
  await expect(hint).toBeVisible();
  await panel.dispatchEvent("dragleave", { dataTransfer });
  await expect(hint).toBeHidden();
});

test("a file dropped behind a question opens nowhere", async ({
  page,
  context,
}) => {
  await openSample(page);
  await page.getByRole("button", { name: /^Image menu/ }).click();
  await page.getByRole("button", { name: "Discard image…" }).click();
  const question = page.getByRole("alertdialog");
  await expect(question).toBeVisible();
  // By selector: a dialog hides the page behind it from roles.
  await dropFile(page, SPHERE, page.locator('[role="application"]'));
  await expect(question).toBeVisible();
  await question.getByRole("button", { name: "Cancel" }).click();
  await expect(question).toBeHidden();
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("840");
  expect(context.pages()).toHaveLength(1);
});

test("the page takes the drags from outside, not its own", async ({ page }) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  const title = page.locator("#dropzone-title");
  await page.getByRole("link", { name: /works in the gallery$/ }).dragTo(title);
  await expect(
    page
      .getByRole("region", { name: "Image editor workspace" })
      .getByRole("alert"),
  ).toHaveCount(0);

  /** Whether the page takes a link dragged over an element. */
  const takesOver = (target: Locator) =>
    target.evaluate((element) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.setData("text/uri-list", "https://example.com/picture.png");
      return !element.dispatchEvent(
        new DragEvent("dragover", {
          dataTransfer,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
  expect(await takesOver(title)).toBe(true);
  await title.dispatchEvent("dragstart");
  expect(await takesOver(title)).toBe(false);
  // Its end can get lost, when what is dragged leaves the page meanwhile.
  await page.mouse.move(200, 300);
  expect(await takesOver(title)).toBe(true);

  // A text field takes a link as its text.
  await page.locator("#image-upload").setInputFiles(SPHERE);
  await expect(live(page)).toContainText("Rendered image is ready");
  expect(await takesOver(page.getByRole("application"))).toBe(true);
  expect(
    await takesOver(page.getByRole("spinbutton", { name: "Output size" })),
  ).toBe(false);
});

test("a paste into a text field stays there", async ({ page }) => {
  await openSample(page);
  const size = page.getByRole("spinbutton", { name: "Output size" });
  await size.focus();
  expect(await pasteImage(page, "pasted.png")).toBe(false);
  // The same paste anywhere else opens the image.
  await page.getByRole("application").focus();
  await expect(size).toHaveValue("840");
  expect(await pasteImage(page, "pasted.png")).toBe(true);
  await expect(size).toHaveValue("4");
});

test("Space held shows the original", async ({ page }) => {
  await openSample(page);
  const canvas = page.getByRole("application");
  await canvas.focus();
  await expect(canvas).toHaveAccessibleName("Processed image canvas");
  const result = await canvasPrint(page);
  await page.keyboard.down(" ");
  await expect(canvas).toHaveAccessibleName("Original image canvas");
  await expect.poll(() => canvasPrint(page)).not.toBe(result);
  const held = await canvasPrint(page);
  await page.keyboard.up(" ");
  await expect(canvas).toHaveAccessibleName("Processed image canvas");
  await expect.poll(() => canvasPrint(page)).toBe(result);
  // It is the picture the Original view shows.
  await page.getByRole("button", { name: "Original", exact: true }).click();
  await expect.poll(() => canvasPrint(page)).toBe(held);
});

test("the compare control switches between original, split and result", async ({
  page,
}) => {
  await openSample(page);
  const compare = page.getByRole("group", { name: "Compare" });
  const canvas = page.getByRole("application");
  // At 1:1 nothing is smoothed: the result has the dither's two colors.
  await page.getByRole("button", { name: "1:1", exact: true }).click();
  await expect
    .poll(async () => (await canvasColors(page)).sort())
    .toEqual(["#000000", "#ffffff"]);
  const result = await canvasPrint(page);

  await compare.getByRole("button", { name: "Original" }).click();
  await expect(canvas).toHaveAccessibleName("Original image canvas");
  await expect
    .poll(async () => (await canvasColors(page)).length)
    .toBeGreaterThan(1000);
  const original = await canvasPrint(page);
  await compare.getByRole("button", { name: "Split" }).click();
  await expect(canvas).toHaveAccessibleName(/split comparison canvas/i);
  await expect.poll(() => canvasPrint(page)).not.toBe(original);
  expect(await canvasPrint(page)).not.toBe(result);
  await compare.getByRole("button", { name: "Result" }).click();
  await expect(canvas).toHaveAccessibleName("Processed image canvas");
  await expect.poll(() => canvasPrint(page)).toBe(result);
});

test("zoom presets count screen pixels per processed pixel", async ({
  page,
}) => {
  await openSample(page);
  const readout = page.getByRole("button", { name: /^Zoom: / });
  await expect(readout).toHaveText(/^Zoom: Fit \d/);
  await readout.click();
  await page.getByRole("button", { name: "4×" }).click();
  await expect(readout).toHaveText("Zoom: 4×");
  await expect(live(page)).toContainText("Zoom 4×.");

  await readout.click();
  await page.getByRole("button", { name: "1:1" }).click();
  await expect(readout).toHaveText("Zoom: 1:1");
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect(readout).toHaveText("Zoom: 80%");
  await readout.click();
  await page.getByRole("button", { name: "Fit" }).click();
  await expect(readout).toHaveText(/^Zoom: Fit \d/);
});

test("the shown frame copies to the clipboard as a PNG", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Clipboard images need Chromium");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/editor?palette=gameboy");
  await page.locator("#image-upload").setInputFiles(SPHERE);
  await expect(live(page)).toContainText("Rendered image is ready");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: /^2x,/ }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save PNG" }).click();
  const saved = readFileSync(await (await download).path());

  await page.getByRole("button", { name: "Export", exact: true }).click();
  await dialog.getByRole("button", { name: /^2x,/ }).click();
  await dialog.getByRole("button", { name: "Copy" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Image copied." }),
  ).toBeVisible();
  // The browser writes the PNG its own way: the pixels are what must match.
  const [copied, file] = await page.evaluate(async (base64) => {
    const read = async (blob: Blob) => {
      const bitmap = await createImageBitmap(blob);
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(bitmap, 0, 0);
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let hash = 0;
      for (const value of data) hash = (hash * 31 + value) | 0;
      return { width: bitmap.width, height: bitmap.height, hash };
    };
    const [item] = await navigator.clipboard.read();
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return [
      await read(await item.getType("image/png")),
      await read(new Blob([bytes], { type: "image/png" })),
    ];
  }, saved.toString("base64"));
  expect(copied).toMatchObject({ width: 500, height: 500 });
  expect(copied).toEqual(file);
});

test("an ASCII render copies and saves the same characters", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/editor?algorithm=ascii");
  await page.locator("#image-upload").setInputFiles(SPHERE);
  await expect(live(page)).toContainText("Rendered image is ready");
  const dialog = page.getByRole("dialog", { name: "Export" });
  const openText = async () => {
    await page.getByRole("button", { name: "Export", exact: true }).click();
    await dialog.getByRole("button", { name: "Text", exact: true }).click();
  };
  await openText();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save text" }).click();
  const saved = readFileSync(await (await download).path(), "utf8");
  // 250 pixels in cells of 12 × 16.
  const lines = saved.trimEnd().split("\n");
  expect(Math.max(...lines.map((line) => line.length))).toBeLessThanOrEqual(21);
  expect(new Set(saved).size).toBeGreaterThan(5);

  await openText();
  await dialog.getByRole("button", { name: "Copy" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Text copied." }),
  ).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(saved);
});

test("Replace image… swaps the image and keeps the settings", async ({
  page,
}) => {
  await openSample(page);
  await diffusion(page).focus();
  await page.keyboard.press("ArrowLeft");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: /^Image menu/ }).click();
  await page.getByRole("button", { name: "Replace image…" }).click();
  await (await chooser).setFiles(SPHERE);
  await expect(
    page.getByRole("button", { name: /^Image menu\W+sphere-250\.png/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("250");
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "0.99");
});

test("the file pill tells the size an image is processed at", async ({
  page,
}) => {
  await page.goto("/editor");
  await page
    .locator("#image-upload")
    .setInputFiles(await imageFile("strip.png", 2, 200, (_, y) => [y, y, y]));
  const pill = page.getByRole("button", { name: /^Image menu/ });
  await expect(pill).toContainText("2 × 200");
  await expect(pill).not.toContainText("→");
  const scale = page.getByRole("slider", { name: "Scale", exact: true });
  await expect(scale).toHaveAttribute("aria-valuenow", "1");
  await scale.focus();
  // 95% of 2 pixels is still 2: only the height tells.
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowLeft");
  await expect(scale).toHaveAttribute("aria-valuenow", "0.95");
  await expect(pill).toContainText("2 × 200 → 2 × 190");
});

test("Extract from image takes the image's own colors", async ({ page }) => {
  // Four flat stripes: with their colors to draw with, nothing to dither.
  const stripes = ["#204080", "#e0a030", "#50b070", "#f0f0e8"];
  const rgb = (hex: string) =>
    [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)) as [
      number,
      number,
      number,
    ];
  await page.goto("/editor");
  const input = page.locator("#image-upload");
  await input.setInputFiles(
    await imageFile("stripes.png", 80, 40, (x) =>
      rgb(stripes[Math.floor(x / 20)]),
    ),
  );
  await expect(live(page)).toContainText("Rendered image is ready");
  await page.getByRole("button", { name: "Palette", exact: true }).click();
  await page.getByRole("button", { name: "Extract from image" }).click();
  await expect(page.getByText("4 colors", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "1:1", exact: true }).click();
  await expect
    .poll(async () => (await canvasColors(page)).sort())
    .toEqual([...stripes].sort());

  // An image of a single color says so in the singular.
  const chooser = page.waitForEvent("filechooser");
  await page.keyboard.press("ControlOrMeta+o");
  await (
    await chooser
  ).setFiles(await imageFile("flat.png", 16, 16, () => rgb(stripes[0])));
  await expect(page.getByText("1 color", { exact: true })).toBeVisible();
});

test("a failed render offers a smaller size and a retry", async ({ page }) => {
  // Every render after the first one fails, as the worker reports errors.
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    let renders = 0;
    Worker.prototype.postMessage = function (
      this: Worker,
      ...args: Parameters<Worker["postMessage"]>
    ) {
      const message = args[0] as { type?: string; id?: number };
      if (message?.type === "render" && ++renders > 1) {
        const data = {
          type: "error",
          id: message.id,
          message: "Out of memory",
          error: { kind: "other" },
        };
        setTimeout(() =>
          this.onmessage?.call(this, new MessageEvent("message", { data })),
        );
        return;
      }
      return post.apply(this, args);
    } as Worker["postMessage"];
  });
  await openSample(page);
  await diffusion(page).focus();
  await page.keyboard.press("ArrowLeft");
  const alert = page.getByRole("alert").filter({ hasText: "Rendering failed" });
  await expect(alert).toBeVisible();

  await alert.getByRole("button", { name: "Try again" }).click();
  // The alert goes while it renders, so focus waits on the canvas.
  await expect(page.getByRole("application")).toBeFocused();
  await expect(alert).toBeVisible();
  await alert
    .getByRole("button", { name: "Reduce size to 414 × 276 px" })
    .click();
  await expect(
    page.getByRole("slider", { name: "Scale", exact: true }),
  ).toHaveAttribute("aria-valuenow", "0.23");

  // An image that then fails to open gets no render actions.
  await expect(alert).toBeVisible();
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(
      new File(["<svg xmlns='http://www.w3.org/2000/svg'/>"], "logo.svg", {
        type: "image/svg+xml",
      }),
    );
    window.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, cancelable: true }),
    );
  });
  const failed = page.getByRole("alert").filter({ hasText: "SVG files" });
  await expect(failed).toBeVisible();
  await expect(failed.getByRole("button", { name: "Try again" })).toHaveCount(
    0,
  );
  await expect(
    failed.getByRole("button", { name: /^Reduce size/ }),
  ).toHaveCount(0);
});

test("Reset's Undo stands for that reset only", async ({ page }) => {
  await openSample(page);
  const scale = page.getByRole("slider", { name: "Scale", exact: true });
  await diffusion(page).focus();
  await page.keyboard.press("ArrowLeft");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  const toast = page.getByRole("status").filter({ hasText: "reset" });
  await expect(toast).toBeVisible();

  // Another change: the reset is no longer the last step, so its Undo goes.
  await scale.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(toast).toBeHidden();
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "1");

  // Undoing the reset some other way closes it too.
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(toast).toBeVisible();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(scale).toHaveAttribute("aria-valuenow", "0.46");
  await expect(toast).toBeHidden();
});

test("a replaced image comes back with Undo", async ({ page }) => {
  await openSample(page);
  // Zoomed in: the next image starts fitted again.
  await page.getByRole("application").focus();
  await page.keyboard.press("4");
  await pasteImage(page, "pasted.png");
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("4");
  await expect(page.getByRole("button", { name: /^Zoom: / })).toHaveText(
    /^Zoom: Fit/,
  );
  const toast = page.getByRole("status").filter({ hasText: "Image replaced" });
  await toast.getByRole("button", { name: "Undo" }).click();
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("840");
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(toast).toBeHidden();
});

test("the page says each render again, however quick", async ({ page }) => {
  await openSample(page);
  // Count what the live region says, from here on.
  await page.evaluate(() => {
    const region = document.querySelector('[aria-live="polite"]')!;
    const said: string[] = [];
    (window as unknown as { said: string[] }).said = said;
    new MutationObserver(() => said.push(region.textContent ?? "")).observe(
      region,
      { childList: true, subtree: true, characterData: true },
    );
  });
  const said = () =>
    page.evaluate(() => (window as unknown as { said: string[] }).said);
  await diffusion(page).focus();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(said).toContain("Rendered image is ready.");
  await page.keyboard.press("ArrowLeft");
  await expect
    .poll(async () =>
      (await said()).filter((text) => text === "Rendered image is ready."),
    )
    .toHaveLength(2);
  // Undone twice in a row is said twice.
  await page.keyboard.press("ControlOrMeta+z");
  await page.keyboard.press("ControlOrMeta+z");
  await expect
    .poll(async () => (await said()).filter((text) => text === "Undone."))
    .toHaveLength(2);
});

test("shortcuts and pastes wait while the Discard dialog is open", async ({
  page,
}) => {
  await openSample(page);
  await diffusion(page).focus();
  await page.keyboard.press("ArrowLeft");
  await page.getByRole("button", { name: "Image menu" }).click();
  await page.getByRole("button", { name: "Discard image…" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Discard image?" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("ControlOrMeta+z");
  await pasteImage(page, "pasted.png");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(diffusion(page)).toHaveAttribute("aria-valuenow", "0.99");
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("840");
});

test("Space still scrolls the page when there is no image to peek at", async ({
  page,
}) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  const prevented = await page.evaluate(() => {
    const event = new KeyboardEvent("keydown", {
      key: " ",
      bubbles: true,
      cancelable: true,
    });
    document.body.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(prevented).toBe(false);
});

test("browser shortcuts pass through the canvas", async ({ page }) => {
  await openSample(page);
  await page.evaluate(() => {
    const seen: boolean[] = [];
    (window as unknown as { prevented: boolean[] }).prevented = seen;
    window.addEventListener("keydown", (event) => {
      if (!["Control", "Meta", "Alt"].includes(event.key)) {
        seen.push(event.defaultPrevented);
      }
    });
  });
  await page.getByRole("application").focus();
  const readout = page.getByRole("button", { name: /^Zoom: / });
  for (const key of ["Control+1", "Meta+2", "Alt+4", "Control+0"]) {
    await page.keyboard.press(key);
  }
  await expect(readout).toHaveText(/^Zoom: Fit/);
  expect(
    await page.evaluate(
      () => (window as unknown as { prevented: boolean[] }).prevented,
    ),
  ).toEqual([false, false, false, false]);
  // The keys alone still zoom.
  await page.keyboard.press("4");
  await expect(readout).toHaveText("Zoom: 4×");
});

test("a toast dismissed from the keyboard gives the focus back", async ({
  page,
}) => {
  await openSample(page);
  await diffusion(page).focus();
  await page.keyboard.press("ArrowLeft");
  const reset = page.getByRole("button", { name: "Reset", exact: true });
  await reset.click();
  const toast = page.getByRole("status").filter({ hasText: "reset" });
  await toast.getByRole("button", { name: "Dismiss" }).focus();
  await page.keyboard.press("Enter");
  await expect(toast).toBeHidden();
  await expect(reset).toBeFocused();
});
