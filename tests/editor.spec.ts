import { expect, test, type Locator, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { canvasColors, canvasPrint, pressFold, WHOLE_IMAGE } from "./helpers";

// 4×4 RGB gradient
const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAANklEQVR4nGNgYGCwsbGpqKjYsmULg4iISEBAQE9Pz4kTJxg0NDRSUlIWLFhw584dhJoPHz4AAOIjFoHzOnRsAAAAAElFTkSuQmCC";

async function upload(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/drop an image/i).setInputFiles({
    name: "gradient.png",
    mimeType: "image/png",
    buffer: Buffer.from(PNG_BASE64, "base64"),
  });
}

test("renders a dithered image and offers a download", async ({ page }) => {
  await page.goto("/editor");
  await upload(page);
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  // A tiny 4×4 result defaults to the largest factor.
  await expect(dialog.getByRole("button", { name: /^8x,/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save PNG" }).click();
  expect((await download).suggestedFilename()).toBe(
    "gradient-floyd-steinberg-8x.png",
  );
});

test("a render worker that fails to load falls back to the main thread", async ({
  page,
}) => {
  await page.route(/worker/i, (route) => route.abort());
  await page.goto("/editor");
  await upload(page);
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
});

test("?algorithm= preselects the algorithm from the catalog", async ({
  page,
}) => {
  await page.goto("/editor?algorithm=bayer-8-8");
  await upload(page);
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Bayer 8×8",
  );
});

test("catalog links open the editor with that algorithm", async ({ page }) => {
  await page.goto("/algorithms/atkinson");
  await page.getByRole("link", { name: "Try it on your image" }).click();
  await expect(page).toHaveURL(/\/editor\?algorithm=atkinson$/);
  await upload(page);
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Atkinson",
  );
});

test("an image can be pasted from the clipboard", async ({ page }) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  await page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const data = new DataTransfer();
    data.items.add(new File([bytes], "pasted.png", { type: "image/png" }));
    window.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, cancelable: true }),
    );
  }, PNG_BASE64);

  await expect(
    page.getByRole("application", { name: "Processed image canvas" }),
  ).toBeVisible();
});

test("a pasted image without a type still opens", async ({ page }) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  await page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const data = new DataTransfer();
    data.items.add(new File([bytes], "pasted", { type: "" }));
    window.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, cancelable: true }),
    );
  }, PNG_BASE64);

  await expect(
    page.getByRole("application", { name: "Processed image canvas" }),
  ).toBeVisible();
});

test("an image dragged out of a web page says to save it first", async ({
  page,
}) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData("text/uri-list", "https://example.com/picture.png");
    document.getElementById("dropzone-title")!.dispatchEvent(
      new DragEvent("drop", {
        dataTransfer: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await expect(
    page.getByRole("alert").filter({ hasText: "dragged from a web page" }),
  ).toBeVisible();
});

test("split view compares original and processed", async ({ page }) => {
  await page.goto("/editor");
  await upload(page);

  const split = page
    .getByRole("group", { name: "Compare" })
    .getByRole("button", { name: "Split" });
  await split.click();
  await expect(split).toHaveAttribute("aria-pressed", "true");

  const canvas = page.getByRole("application", {
    name: /split comparison canvas/i,
  });
  const halved = await canvasPrint(page);
  await canvas.focus();
  await page.keyboard.press("]");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Divider at 55%.",
  );
  await expect.poll(() => canvasPrint(page)).not.toBe(halved);
  // Back where it was, the same picture.
  await page.keyboard.press("[");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Divider at 50%.",
  );
  await expect.poll(() => canvasPrint(page)).toBe(halved);
});

test("unsupported files show an actionable error", async ({ page }) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/drop an image/i).setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("hello"),
  });
  await expect(
    page.getByRole("alert").filter({ hasText: "is not an image" }),
  ).toBeVisible();
});

test("SVG files are rejected with a specific message", async ({ page }) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/drop an image/i).setInputFiles({
    name: "logo.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
  });
  await expect(
    page.getByRole("alert").filter({ hasText: "SVG files aren’t supported" }),
  ).toBeVisible();
});

test("catalog cards open the algorithm page from anywhere on the card", async ({
  page,
}) => {
  await page.goto("/algorithms");
  await page.waitForLoadState("networkidle");
  // Click the card's preview, not its title.
  const preview = page.getByAltText(/dithered with Stucki in 1-bit$/);
  await preview.scrollIntoViewIfNeeded();
  const box = await preview.boundingBox();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await expect(page).toHaveURL(/\/algorithms\/stucki$/);
});

const SPHERE = "tests/fixtures/sphere-250.png";

test("palette mode dithers to a preset and names the export", async ({
  page,
}) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/drop an image/i).setInputFiles(SPHERE);

  await page.getByRole("button", { name: "Palette", exact: true }).click();
  await page.getByRole("combobox", { name: "Palette" }).click();
  await page.getByRole("option", { name: "Game Boy", exact: true }).click();
  // Game Boy defaults to matching by brightness.
  await expect(
    page.getByRole("button", { name: "Brightness", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("4 colors")).toBeVisible();

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: /^1x,/ }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save PNG" }).click();
  expect((await download).suggestedFilename()).toBe(
    "sphere-250-floyd-steinberg-gameboy.png",
  );
});

test("CMYK mode screens each ink at its angle and names the export", async ({
  page,
}) => {
  await page.goto("/editor?algorithm=halftone");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/drop an image/i).setInputFiles(SPHERE);
  await page.getByRole("button", { name: "CMYK", exact: true }).click();

  const inks = page.getByRole("list", { name: "Inks" });
  await expect(inks.getByRole("listitem")).toHaveText([
    "Cyanscreen at 15°",
    "Magentascreen at 75°",
    "Yellowscreen at 0°",
    "Blackscreen at 45°",
  ]);
  // Turning the screen turns every ink with it.
  await page.getByRole("slider", { name: "Screen angle" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(inks.getByRole("listitem").nth(1)).toHaveText(
    "Magentascreen at 82.5°",
  );
  await expect(page.getByRole("slider", { name: "Black ink" })).toHaveAttribute(
    "aria-valuetext",
    "50%",
  );

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: /^1x,/ }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save PNG" }).click();
  expect((await download).suggestedFilename()).toBe(
    "sphere-250-halftone-cmyk.png",
  );
});

test("pixel art preset targets ~12k pixels with PICO-8 and Bayer 2×2", async ({
  page,
}) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  // 250×250 sphere → 111×111 (≈ 128×96 worth of pixels).
  await page.getByLabel(/drop an image/i).setInputFiles(SPHERE);
  await page.getByRole("button", { name: "Pixel art", exact: true }).click();

  await expect(
    page.getByRole("button", { name: "Reset", exact: true }),
  ).toBeVisible();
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

test("each look sets its own resolution, and saved looks keep theirs", async ({
  page,
}) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/drop an image/i).setInputFiles(SPHERE);
  const width = page.getByRole("spinbutton", { name: "Output size" });
  const look = (name: string) =>
    page.getByRole("button", { name, exact: true });

  await look("Pixel art").click();
  await expect(width).toHaveValue("111");
  // Back to the image's own pixels, not pixel art's.
  await look("Newsprint").click();
  await expect(width).toHaveValue("250");
  // About the Game Boy's 160 × 144 pixels: 152 × 152.
  await look("Game Boy").click();
  await expect(width).toHaveValue("152");

  // A look saved at pixel art's size comes back at it.
  await look("Pixel art").click();
  await page.getByRole("button", { name: "Save look" }).click();
  await page.getByLabel("Look name").fill("Tiny");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Save look" })).toBeHidden();
  await look("Newsprint").click();
  await expect(width).toHaveValue("250");
  await look("Tiny").click();
  await expect(width).toHaveValue("111");
  await expect(look("Tiny")).toHaveAttribute("aria-pressed", "true");
});

test("a typed output size sets the scale", async ({ page }) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/drop an image/i).setInputFiles(SPHERE);

  const width = page.getByRole("spinbutton", { name: "Output size" });
  await width.fill("100");
  await width.press("Enter");
  await expect(
    page.getByRole("slider", { name: "Scale", exact: true }),
  ).toHaveAttribute("aria-valuetext", "40%");
});

test("custom palette colors can be added and removed", async ({ page }) => {
  await page.goto("/editor");
  await upload(page);
  await page.getByRole("button", { name: "Palette", exact: true }).click();
  await page.getByRole("button", { name: "Edit colors" }).click();

  await expect(page.getByLabel(/^Color \d+$/)).toHaveCount(16);
  await page.getByRole("button", { name: "Remove color 16" }).click();
  await expect(page.getByLabel(/^Color \d+$/)).toHaveCount(15);
  await page.getByRole("button", { name: "Add color" }).click();
  await expect(page.getByLabel(/^Color \d+$/)).toHaveCount(16);
});

test("a palette can be imported from pasted text or a file", async ({
  page,
}) => {
  await page.goto("/editor");
  await upload(page);
  await page.getByRole("button", { name: "Palette", exact: true }).click();

  await page.getByRole("button", { name: "Import", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Import a palette" });
  await dialog.getByLabel("Colors").fill("nothing here");
  await dialog.getByRole("button", { name: "Import colors" }).click();
  await expect(dialog.getByRole("alert")).toContainText("No colors found");
  // The field says it too, when it takes the focus back.
  await expect(dialog.getByLabel("Colors")).toHaveAccessibleDescription(
    /^No colors found.*Paste hex codes/,
  );

  await dialog.getByLabel("Colors").fill("#1a1c2c, #5d275d, #b13e53");
  await dialog.getByRole("button", { name: "Import colors" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "Custom",
  );
  await expect(page.getByLabel(/^Color \d+$/)).toHaveCount(3);
  await expect(page.getByLabel("Color 2", { exact: true })).toHaveValue(
    "#5d275d",
  );
  await expect(page.getByText("Imported 3 colors.")).toBeVisible();

  await page.getByRole("button", { name: "Import", exact: true }).click();
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "sweetie.gpl",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "GIMP Palette\nName: Sweetie\n#\n26 28 44\n93 39 93\n177 62 83\n239 125 87\n",
    ),
  });
  await expect(dialog).toBeHidden();
  await expect(page.getByLabel(/^Color \d+$/)).toHaveCount(4);
  await expect(page.getByText("Imported 4 colors from Sweetie.")).toBeVisible();
});

test("'None' is offered as a no-dithering choice", async ({ page }) => {
  await page.goto("/editor");
  await upload(page);
  await page.getByRole("combobox", { name: "Algorithm" }).click();
  await page.getByRole("option", { name: "None (nearest color)" }).click();
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "None (nearest color)",
  );
});

test("the empty editor starts from a work, with its settings", async ({
  page,
}) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  const works = page.getByRole("list", {
    name: "No image handy? Start from a work",
  });
  await expect(works.getByRole("button")).toHaveCount(3);
  await works.getByRole("button", { name: /^The Great Wave/ }).click();

  await expect(
    page.getByRole("application", { name: "Processed image canvas" }),
  ).toBeVisible();
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("800");
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Halftone",
  );
  await expect(
    page.getByRole("button", { name: "CMYK", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /^Image menu/ })).toContainText(
    "the-great-wave.jpg",
  );
});

test("the start is never cut, on any screen", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/editor");
  const workspace = page.getByRole("region", {
    name: "Image editor workspace",
  });
  const picture = workspace.locator("svg").first();
  const gallery = workspace.getByRole("link", { name: /works in the gallery/ });
  const formats = workspace.getByText("PNG · JPEG");
  const works = page.getByRole("list", { name: /^No image handy/ });
  const box = async (locator: Locator) => (await locator.boundingBox())!;
  const rows = async () => {
    const buttons = await works.getByRole("button").all();
    return new Set(
      await Promise.all(buttons.map(async (b) => (await box(b)).y)),
    ).size;
  };

  // A tablet on its side: one row of works, all of it in sight.
  expect(await rows()).toBe(1);
  const top = (await box(workspace)).y;
  expect((await box(picture)).y).toBeGreaterThan(top);
  const link = await box(gallery);
  expect(link.y + link.height).toBeLessThan((await box(formats)).y);

  // Shorter than the start: it scrolls inside its frame, never the page.
  await page.setViewportSize({ width: 1024, height: 560 });
  expect((await box(picture)).y).toBeGreaterThan(top);
  await expect(gallery).not.toBeInViewport({ ratio: 1 });
  await gallery.scrollIntoViewIfNeeded();
  await expect(gallery).toBeInViewport({ ratio: 1 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    ),
  ).toBe(0);

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await rows()).toBe(3);
});

test("?palette= switches to palette mode with that palette", async ({
  page,
}) => {
  await page.goto("/editor?palette=gameboy&algorithm=bayer-4-4");
  await page.waitForLoadState("networkidle");
  // Settings of the visitor's own: a work brings only its picture.
  await expect(
    page.getByText("No image handy? Try Bayer 4×4 · Game Boy on a work"),
  ).toBeVisible();
  await page.getByRole("button", { name: /^The Great Wave/ }).click();

  await expect(
    page.getByRole("button", { name: "Palette", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "Game Boy",
  );
  await expect(
    page.getByRole("button", { name: "Brightness", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Bayer 4×4",
  );
});

for (const gone of ["darkroom", "pixelsynth"]) {
  test(`?palette=${gone}, a palette that is gone, opens PICO-8`, async ({
    page,
  }) => {
    await page.goto(`/editor?palette=${gone}&sample=1`);
    await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
      "PICO-8",
    );
    await expect(
      page.getByRole("button", { name: "Color", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  });
}

test("palette cards open the editor with that palette", async ({ page }) => {
  // A palette without a page of its own goes straight to the editor.
  await page.goto("/palettes");
  await expect(
    page.getByRole("link", { name: "Grayscale 4 (opens the editor)" }),
  ).toHaveAttribute("href", "/editor?palette=grayscale-4");

  // One with a page goes there first.
  await page
    .getByRole("article", { name: "Cyanotype" })
    .getByRole("link")
    .click();
  await expect(page).toHaveURL(/\/palettes\/cyanotype$/);
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "Use Cyanotype in the editor" }).click();
  await expect(page).toHaveURL(/\/editor\?palette=cyanotype$/);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /^Overworld/ }).click();
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "Cyanotype",
  );
});

test("the palettes page link applies the full pixel art preset", async ({
  page,
}) => {
  await page.goto("/palettes");
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "Try the pixel art preset" }).click();
  await expect(page).toHaveURL(/\/editor\?preset=pixel-art$/);
  // The visitor picks the image, here a work: the waiting preset wins over
  // its recipe.
  await page.getByRole("button", { name: /^Earthrise/ }).click();

  // Earthrise 800×600 → 128×96, rendered on arrival.
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("128");
  await expect(
    page.getByRole("button", { name: "Reset", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Bayer 2×2",
  );
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "PICO-8",
  );
});

test("1-bit mode shows the dot colors in use, and only those", async ({
  page,
}) => {
  await page.goto("/editor");
  await upload(page);

  await expect(
    page.getByRole("button", { name: "1-bit", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const color = page.locator("#panel-color");
  const counts = color.getByRole("group", { name: "Dot colors" });
  await expect(counts.getByRole("button", { name: "1 color" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const swatches = () =>
    color
      .locator('input[type="color"]')
      .evaluateAll((inputs) =>
        inputs.map((input) =>
          (input as HTMLInputElement).labels![0].textContent!.trim(),
        ),
      );
  const sliderNames = () =>
    color
      .getByRole("slider")
      .evaluateAll((sliders) =>
        sliders.map(
          (slider) =>
            document.getElementById(slider.getAttribute("aria-labelledby")!)!
              .innerText,
        ),
      );
  // One color is the dots' own. Bands come with a second and a third, and
  // the lightest has no bound to move: it goes up to white.
  for (const [count, colors, sliders] of [
    [
      "2 colors",
      ["Highlights color", "Midtones color", "Background"],
      ["Midtones", "Misregistration"],
    ],
    [
      "3 colors",
      ["Highlights color", "Midtones color", "Shadows color", "Background"],
      ["Midtones", "Shadows", "Misregistration"],
    ],
    ["1 color", ["Dots", "Background"], []],
  ] as const) {
    await counts.getByRole("button", { name: count }).click();
    await expect.poll(swatches, { message: count }).toEqual(colors);
    await expect.poll(sliderNames, { message: count }).toEqual(sliders);
  }
});

test("?sample=1 opens the editor on the sample image", async ({ page }) => {
  await page.goto("/editor?sample=1");

  await expect(
    page.getByRole("application", { name: "Processed image canvas" }),
  ).toBeVisible();
  // 1800 × 1200, at the size images open at.
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("840");
});

test("?sample=1&preset=pixel-art opens on the pixelated sample", async ({
  page,
}) => {
  await page.goto("/editor?sample=1&preset=pixel-art");

  // Sample 1800×1200 → 136×91, dithered right away.
  await expect(
    page.getByRole("button", { name: "Reset", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("136");
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "PICO-8",
  );
});

test("'Report a bug' carries the settings, never the image", async ({
  page,
}) => {
  await page.goto("/editor?algorithm=atkinson");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/drop an image/i).setInputFiles(SPHERE);
  await page.getByRole("button", { name: "Editor help" }).click();

  const href = await page
    .getByRole("link", { name: /Report a bug/ })
    .getAttribute("href");
  const url = new URL(href!);
  expect(url.pathname).toBe("/m4rcone/pixel-synth/issues/new");
  expect(url.searchParams.get("template")).toBe("bug.yml");
  const context = url.searchParams.get("context")!;
  expect(context).toContain("Algorithm: atkinson");
  expect(context).toContain("Changed settings: none");
  expect(context).toContain("Image: 250 × 250 px");
  expect(href).not.toContain("sphere");
  await expect(
    page.getByRole("link", { name: /Suggest a feature/ }),
  ).toHaveAttribute("href", /\/discussions\/new\?category=ideas$/);
});

test("a settings link reopens the editor with the same look", async ({
  page,
  context,
  browserName,
}) => {
  if (browserName === "chromium") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  }
  await page.goto("/editor?sample=1&algorithm=atkinson&palette=gameboy");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  const contrast = page.getByRole("slider", { name: "Contrast" });
  await contrast.focus();
  await page.keyboard.press("ArrowRight");
  await expect(contrast).toHaveAttribute("aria-valuetext", "0.01");

  await page.getByRole("button", { name: "Share settings" }).click();
  const link = await page.getByLabel("Settings link").inputValue();
  expect(new URL(link).pathname).toBe("/editor");
  expect(link).not.toContain("synthwave");
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText("Link copied to the clipboard.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);

  const other = await context.newPage();
  const { pathname, search } = new URL(link);
  await other.goto(pathname + search);
  await other.waitForLoadState("networkidle");
  await other.getByRole("button", { name: /^The Great Wave/ }).click();

  // Dithered right away, with every shared setting.
  await expect(
    other.getByRole("button", { name: "Reset", exact: true }),
  ).toBeVisible();
  await expect(other.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Atkinson",
  );
  await expect(other.getByRole("combobox", { name: "Palette" })).toContainText(
    "Game Boy",
  );
  await expect(other.getByRole("slider", { name: "Contrast" })).toHaveAttribute(
    "aria-valuetext",
    "0.01",
  );
});

test("an unreadable settings link says so", async ({ page }) => {
  await page.goto("/editor?s=not-a-code");
  await expect(
    page.getByRole("alert").filter({ hasText: "settings link can’t be read" }),
  ).toBeVisible();
});

test("a settings link's custom palette wins over the saved one", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "pixelsynth:custom-palette",
      JSON.stringify(["#111111", "#222222", "#333333", "#444444", "#555555"]),
    );
  });
  const code = Buffer.from(
    JSON.stringify({
      v: 1,
      color: { mode: "palette", palette: "custom" },
      custom: ["#000000", "#ff0000", "#ffffff"],
    }),
  ).toString("base64url");
  await page.goto(`/editor?sample=1&s=${code}`);
  // The custom palette's color editor is open by default.
  await expect(page.getByLabel(/^Color \d+$/)).toHaveCount(3);
  await expect(page.getByLabel("Color 2", { exact: true })).toHaveValue(
    "#ff0000",
  );
});

test("error diffusion strength shows only for diffusion algorithms", async ({
  page,
}) => {
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );

  const diffusion = page.getByRole("slider", { name: "Error diffusion" });
  await expect(diffusion).toHaveAttribute("aria-valuetext", "100%");
  await diffusion.focus();
  await page.keyboard.press("Home");
  await expect(diffusion).toHaveAttribute("aria-valuetext", "0%");

  await page.getByRole("combobox", { name: "Algorithm" }).click();
  await page.getByRole("option", { name: "Bayer 4×4" }).click();
  await expect(diffusion).toHaveCount(0);

  await pressFold(page, "More filters");
  const saturation = page.getByRole("slider", { name: "Saturation" });
  await saturation.focus();
  await page.keyboard.press("Home");
  await expect(saturation).toHaveAttribute("aria-valuetext", "-1.00");
});

test("ASCII takes a character set, a size and a text, and saves as text", async ({
  page,
}) => {
  await page.goto("/editor?sample=1&algorithm=ascii");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  // Characters have no error to diffuse and no screen to turn.
  await expect(
    page.getByRole("slider", { name: "Error diffusion" }),
  ).toHaveCount(0);
  await expect(page.getByRole("slider", { name: "Screen size" })).toHaveCount(
    0,
  );

  const size = page.getByRole("slider", { name: "Character size" });
  await expect(size).toHaveAttribute("aria-valuetext", "16 px");
  await expect(page.getByText("70 × 35 characters")).toBeVisible();
  let last = await canvasPrint(page);
  await size.focus();
  await page.keyboard.press("ArrowRight");
  await expect(size).toHaveAttribute("aria-valuetext", "24 px");
  await expect(page.getByText("47 × 24 characters")).toBeVisible();
  await expect
    .poll(() => canvasPrint(page), { message: "the size changes the image" })
    .not.toBe(last);

  const set = page.getByRole("combobox", { name: "Character set" });
  for (const name of ["Detailed", "Blocks", "Digits", "Custom", "Your text"]) {
    last = await canvasPrint(page);
    await set.click();
    await page.getByRole("option", { name, exact: true }).click();
    await expect(set).toHaveText(name);
    await expect
      .poll(() => canvasPrint(page), { message: `${name} changes the image` })
      .not.toBe(last);
  }

  // What the font can't draw is dropped as it is typed, and the typing is
  // one step of history.
  const text = page.getByRole("textbox", { name: "Your text" });
  await expect(text).toHaveValue("PixelSynth");
  last = await canvasPrint(page);
  await text.fill("Olá,  mundo ✨");
  await expect(text).toHaveValue("Ola, mundo ");
  await text.press("Enter");
  await expect
    .poll(() => canvasPrint(page), { message: "the text changes the image" })
    .not.toBe(last);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(text).toHaveValue("PixelSynth");
  await page.getByRole("button", { name: "Redo" }).click();
  await expect(text).toHaveValue("Ola, mundo ");

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: "Text", exact: true }).click();
  await expect(dialog).toContainText("47 to a line and 24 lines");
  await expect(dialog.getByRole("group", { name: "Size" })).toHaveCount(0);
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save text" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("synthwave-sunset-ascii.txt");
  const lines = readFileSync(await file.path(), "utf8").split("\n");
  expect(lines).toHaveLength(25);
  expect(lines.slice(0, 24).every((line) => line.length === 47)).toBe(true);
  expect(lines.join("")).toMatch(/Ola, mundo/);

  // Other algorithms have no characters to save.
  await page.getByRole("combobox", { name: "Algorithm" }).click();
  await page.getByRole("option", { name: "Bayer 4×4" }).click();
  await expect(set).toHaveCount(0);
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await expect(
    dialog.getByRole("button", { name: "PNG", exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Text", exact: true }),
  ).toHaveCount(0);
});

test("Edge ASCII traces edges, and a palette picks which way characters read", async ({
  page,
}) => {
  await page.goto("/editor?sample=1&algorithm=edge-ascii");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  const edges = page.getByRole("slider", { name: "Edges" });
  await expect(edges).toHaveAttribute("aria-valuetext", "50");
  const last = await canvasPrint(page);
  await edges.focus();
  await page.keyboard.press("End");
  await expect(edges).toHaveAttribute("aria-valuetext", "100");
  await expect
    .poll(() => canvasPrint(page), { message: "edges change the image" })
    .not.toBe(last);

  // In 1-bit the dot and background colors say which way characters read.
  const polarity = page.getByRole("group", { name: "Characters" });
  await expect(polarity).toHaveCount(0);
  await page.getByRole("button", { name: "Palette", exact: true }).click();
  await expect(
    polarity.getByRole("button", { name: "Light on dark" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("slider", { name: "Threshold" })).toHaveCount(0);
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  // What lies between the characters is the most of the picture: PICO-8's
  // black, then its white.
  await page.getByRole("button", { name: "1:1", exact: true }).click();
  const behind = async () => (await canvasColors(page))[0];
  await expect.poll(behind).toBe("#000000");
  await polarity.getByRole("button", { name: "Dark on light" }).click();
  await expect.poll(behind).toBe("#fff1e8");
  await polarity.getByRole("button", { name: "Light on dark" }).click();
  await expect.poll(behind).toBe("#000000");

  // ASCII shares everything but the edges.
  await page.getByRole("combobox", { name: "Algorithm" }).click();
  await page.getByRole("option", { name: "ASCII", exact: true }).click();
  await expect(edges).toHaveCount(0);
  await expect(polarity).toBeVisible();
});

test("halftone screens show their size, angle and shape", async ({ page }) => {
  await page.goto("/editor?sample=1&algorithm=halftone");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  await expect(
    page.getByRole("slider", { name: "Error diffusion" }),
  ).toHaveCount(0);

  const size = page.getByRole("slider", { name: "Screen size" });
  const angle = page.getByRole("slider", { name: "Screen angle" });
  await expect(size).toHaveAttribute("aria-valuetext", "8 px");
  await expect(angle).toHaveAttribute("aria-valuetext", "45°");

  const before = await canvasPrint(page);
  await angle.focus();
  await page.keyboard.press("ArrowRight");
  await expect(angle).toHaveAttribute("aria-valuetext", "52.5°");
  await expect
    .poll(() => canvasPrint(page), { message: "angle changes the image" })
    .not.toBe(before);

  const shape = page.getByRole("combobox", { name: "Dot shape" });
  const round = await canvasPrint(page);
  for (const name of ["Ellipse", "Square", "Diamond", "Cross"]) {
    await shape.click();
    await page.getByRole("option", { name, exact: true }).click();
    await expect(shape).toHaveText(name);
  }
  await expect
    .poll(() => canvasPrint(page), { message: "the shape changes the image" })
    .not.toBe(round);

  // Line Screen shares size and angle, but has no dot shape.
  await page.getByRole("combobox", { name: "Algorithm" }).click();
  await page.getByRole("option", { name: "Line Screen" }).click();
  await expect(angle).toHaveAttribute("aria-valuetext", "52.5°");
  await expect(shape).toHaveCount(0);

  // Lines bend: displacement and wave, with a wave length once waving.
  const displace = page.getByRole("slider", { name: "Displacement" });
  await expect(displace).toHaveAttribute("aria-valuetext", "0 lines");
  const straight = await canvasPrint(page);
  await displace.focus();
  await page.keyboard.press("PageUp");
  await expect
    .poll(() => canvasPrint(page), { message: "displacement bends the lines" })
    .not.toBe(straight);
  const wavelength = page.getByRole("slider", { name: "Wave length" });
  await expect(wavelength).toHaveCount(0);
  await page.getByRole("slider", { name: "Wave", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(wavelength).toHaveAttribute("aria-valuetext", "12 lines");

  // Cross-Hatch keeps its lines straight: size and angle only.
  const bent = await canvasPrint(page);
  await page.getByRole("combobox", { name: "Algorithm" }).click();
  await page.getByRole("option", { name: "Cross-Hatch" }).click();
  await expect(angle).toHaveAttribute("aria-valuetext", "52.5°");
  await expect(displace).toHaveCount(0);
  await expect(shape).toHaveCount(0);
  await expect
    .poll(() => canvasPrint(page), { message: "the hatch changes the image" })
    .not.toBe(bent);

  await page.getByRole("combobox", { name: "Algorithm" }).click();
  await page.getByRole("option", { name: "Bayer 4×4" }).click();
  await expect(size).toHaveCount(0);
});

test("threshold, scan order, seed and linear light change the image", async ({
  page,
}) => {
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  const original = await canvasPrint(page);

  // Floyd–Steinberg scans serpentine; raster moves the dots, and going
  // back restores them.
  await pressFold(page, "More options for the dither");
  const scan = page.getByRole("group", { name: "Scan order" });
  await expect(
    scan.getByRole("button", { name: "Serpentine" }),
  ).toHaveAttribute("aria-pressed", "true");
  await scan.getByRole("button", { name: "Raster" }).click();
  await expect
    .poll(() => canvasPrint(page), { message: "raster changes the image" })
    .not.toBe(original);
  await scan.getByRole("button", { name: "Serpentine" }).click();
  await expect.poll(() => canvasPrint(page)).toBe(original);

  const threshold = page.getByRole("slider", { name: "Threshold" });
  await expect(threshold).toHaveAttribute("aria-valuetext", "128");
  await threshold.focus();
  await page.keyboard.press("PageUp");
  await expect
    .poll(() => canvasPrint(page), { message: "the threshold moves the dots" })
    .not.toBe(original);
  await page
    .getByRole("button", { name: "Reset threshold to default" })
    .click();
  await expect.poll(() => canvasPrint(page)).toBe(original);

  const linear = page.getByRole("checkbox", { name: "Linear light" });
  await linear.check();
  await expect
    .poll(() => canvasPrint(page), { message: "linear light darkens it" })
    .not.toBe(original);
  await linear.uncheck();
  await expect.poll(() => canvasPrint(page)).toBe(original);

  // Random dither has a seed and no scan order; a new seed, a new grain.
  await page.getByRole("combobox", { name: "Algorithm" }).click();
  await page.getByRole("option", { name: "Random", exact: true }).click();
  await expect(scan).toHaveCount(0);
  await expect
    .poll(() => canvasPrint(page), { message: "random dither renders" })
    .not.toBe(original);
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  const grain = await canvasPrint(page);
  const seed = page.getByRole("status", { name: "Seed" });
  const first = await seed.innerText();
  const reroll = page.getByRole("button", { name: "Reroll" });
  await reroll.click();
  await expect
    .poll(() => canvasPrint(page), { message: "a new seed, a new grain" })
    .not.toBe(grain);
  // Typed again, the first seed gives its grain again.
  await expect(seed).not.toHaveText(first);
  await seed.getByRole("button").click();
  await page.keyboard.type(first);
  await page.keyboard.press("Enter");
  await expect(seed).toHaveText(first);
  await expect(reroll).toBeFocused();
  await expect
    .poll(() => canvasPrint(page), { message: "the same seed and grain" })
    .toBe(grain);

  // Palettes pick the nearest color: no threshold.
  await page.getByRole("button", { name: "Palette", exact: true }).click();
  await expect(threshold).toHaveCount(0);
});

test("editing the NES palette keeps all 54 colors", async ({ page }) => {
  await page.goto("/editor?sample=1&palette=nes");
  await page.getByRole("button", { name: "Edit colors" }).click();
  await expect(page.getByLabel(/^Color \d+$/)).toHaveCount(54);
});

test("the save dialog blocks sizes browsers can't draw", async ({ page }) => {
  await page.goto(`/editor?sample=1&${WHOLE_IMAGE}`);
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });

  // 1800 × 1200 at ×8 is 14400 × 9600, past Firefox's canvas area limit.
  await expect(dialog.getByRole("button", { name: /^8x,/ })).toBeDisabled();
  await expect(dialog.getByRole("button", { name: /^4x,/ })).toBeEnabled();
  await expect(dialog).toContainText("×8 is too large for browsers to draw.");
});

/**
 * A render worker that can't encode PNGs, as without CompressionStream: the
 * save dialog falls back to the canvas.
 */
async function withoutWorkerPng(page: Page) {
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (
      this: Worker,
      ...args: Parameters<Worker["postMessage"]>
    ) {
      const message = args[0] as { type?: string; id?: number };
      if (message?.type === "export-png") {
        const data = {
          type: "error",
          id: message.id,
          message: "No CompressionStream",
          error: { kind: "unsupported" },
        };
        setTimeout(() =>
          this.onmessage?.call(this, new MessageEvent("message", { data })),
        );
        return;
      }
      return post.apply(this, args);
    } as Worker["postMessage"];
  });
}

test("where the worker can't encode a PNG, the canvas saves it", async ({
  page,
}) => {
  await withoutWorkerPng(page);
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: /^1x,/ }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save PNG" }).click();
  const png = readFileSync(await (await download).path());
  expect([...png.subarray(1, 4)]).toEqual([80, 78, 71]);
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([840, 560]);
});

test("a failed export says so and keeps the dialog open", async ({ page }) => {
  // What browsers do past their canvas limits: no blob, no error. The
  // worker can't encode the PNG either, so both ways of saving fail.
  await withoutWorkerPng(page);
  // Nothing fades, so contrast is measured on the final colors.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      callback(null);
    };
  });
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: "Save PNG" }).click();

  await expect(dialog.getByRole("alert")).toContainText(
    "Your browser couldn’t create a 1680 × 1120 image.",
  );
  await expect(dialog).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("exports are indexed PNGs at the smallest bit depth", async ({ page }) => {
  await page.goto("/editor?sample=1&palette=gameboy");
  const header = async (factor: string) => {
    await page.getByRole("button", { name: "Export", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Export" });
    await dialog
      .getByRole("button", { name: new RegExp(`^${factor}x,`) })
      .click();
    const download = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Save PNG" }).click();
    const png = readFileSync((await (await download).path())!);
    // IHDR data: width, height, bit depth, color type.
    return {
      width: png.readUInt32BE(16),
      height: png.readUInt32BE(20),
      depth: png[24],
      colorType: png[25],
    };
  };

  // Game Boy: 4 colors, 2 bits per pixel, palette color type.
  expect(await header("1")).toEqual({
    width: 840,
    height: 560,
    depth: 2,
    colorType: 3,
  });
  expect(await header("2")).toMatchObject({ width: 1680, height: 1120 });
});

test("a transparent 1-bit background saves as a PNG with transparency", async ({
  page,
}) => {
  await page.goto("/editor?sample=1");
  await page.getByRole("checkbox", { name: "Transparent" }).click();
  await expect(page.getByLabel("Background", { exact: true })).toBeDisabled();
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: /^1x,/ }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save PNG" }).click();
  const png = readFileSync((await (await download).path())!);
  // Indexed, with a tRNS chunk marking the unlit color transparent.
  expect(png[25]).toBe(3);
  expect(png.includes(Buffer.from("tRNS"))).toBe(true);

  // Unchecking brings back a solid background.
  await page.getByRole("checkbox", { name: "Transparent" }).click();
  await expect(page.getByLabel("Background", { exact: true })).toBeEnabled();
});

test("after a reset, transparency toggles back to the default background", async ({
  page,
}) => {
  await page.goto("/editor?sample=1");
  const background = page.getByLabel("Background", { exact: true });
  const transparent = page.getByRole("checkbox", { name: "Transparent" });
  await background.fill("#1e88e5");
  await expect(background).toHaveValue("#1e88e5");

  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(background).toHaveValue("#000000");

  await transparent.click();
  await transparent.click();
  await expect(background).toHaveValue("#000000");

  // A color picked before turning transparency on still comes back.
  await background.fill("#e53935");
  await transparent.click();
  await transparent.click();
  await expect(background).toHaveValue("#e53935");
});

test("levels points can't cross and gamma sits in the middle", async ({
  page,
}) => {
  await page.goto("/editor?sample=1");
  await expect(page.getByRole("application")).toBeVisible();
  await pressFold(page, "More filters");
  const black = page.getByRole("slider", { name: "Black point" });
  const white = page.getByRole("slider", { name: "White point" });
  const gamma = page.getByRole("slider", { name: "Gamma" });
  const value = async (slider: typeof black) =>
    Number(await slider.getAttribute("aria-valuenow"));
  const thumbLeft = (slider: typeof black) =>
    slider.evaluate((el) => (el.parentElement as HTMLElement).style.left);

  await expect(gamma).toHaveAttribute("aria-valuetext", "1.00");
  await gamma.focus();
  await page.keyboard.press("ArrowRight");
  await expect(gamma).not.toHaveAttribute("aria-valuetext", "1.00");
  // The lowest gamma stays on the slider (1/3, not a rounded 0.33).
  await page.keyboard.press("Home");
  await expect(gamma).toHaveAttribute("aria-valuenow", "-1");
  await expect(gamma).toHaveAttribute("aria-valuetext", "0.33");

  // Moving one point never moves the other's thumb or changes its range.
  await black.focus();
  for (let i = 0; i < 64; i++) await page.keyboard.press("ArrowRight");
  const blackLeft = await thumbLeft(black);
  await white.focus();
  for (let i = 0; i < 12; i++) await page.keyboard.press("PageDown");
  expect(await thumbLeft(black)).toBe(blackLeft);
  await expect(black).toHaveAttribute("aria-valuemax", "254");

  // Pushing a point into the other stops one step short of it.
  const whiteValue = await value(white);
  await black.focus();
  await page.keyboard.press("End");
  await expect(black).toHaveAttribute("aria-valuenow", String(whiteValue - 1));
  await white.focus();
  await page.keyboard.press("Home");
  await expect(white).toHaveAttribute("aria-valuenow", String(whiteValue));

  // With the black point at its highest, the white point still moves
  // (away from it) and the black point can move back down.
  await page.keyboard.press("End");
  await black.focus();
  await page.keyboard.press("End");
  await expect(black).toHaveAttribute("aria-valuenow", "254");
  await expect(white).toHaveAttribute("aria-valuemin", "1");
  for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowLeft");
  await expect(black).toHaveAttribute("aria-valuenow", "244");
  await white.focus();
  await page.keyboard.press("Home");
  await expect(white).toHaveAttribute("aria-valuenow", "245");
});

test("every filter changes the image, and its reset restores it exactly", async ({
  page,
}) => {
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  const original = await canvasPrint(page);
  await pressFold(page, "More filters");

  // Keys that move each slider off its default; blur needs a few steps
  // before it is visible at all.
  const moves: [string, string, number][] = [
    ["Black point", "PageUp", 1],
    ["Gamma", "PageUp", 1],
    ["White point", "PageDown", 1],
    ["Contrast", "PageUp", 1],
    ["Brightness", "PageUp", 1],
    ["Saturation", "PageUp", 3],
    ["Sharpen", "PageUp", 3],
    ["Noise", "PageUp", 1],
    ["Blur", "PageUp", 5],
    ["Edges", "PageUp", 5],
  ];
  for (const [label, key, times] of moves) {
    await page.getByRole("slider", { name: label }).focus();
    for (let i = 0; i < times; i++) await page.keyboard.press(key);
    await expect
      .poll(() => canvasPrint(page), { message: `${label} changes the image` })
      .not.toBe(original);

    await page
      .getByRole("button", { name: `Reset ${label.toLowerCase()} to default` })
      .click();
    await expect
      .poll(() => canvasPrint(page), { message: `${label} reset restores it` })
      .toBe(original);
  }
});

/** Share of the canvas that is lit, of what the image covers. */
function litShare(page: Page) {
  return page
    .getByRole("application")
    .locator("canvas")
    .evaluate((canvas: HTMLCanvasElement) => {
      const { data } = canvas
        .getContext("2d")!
        .getImageData(0, 0, canvas.width, canvas.height);
      let lit = 0;
      let covered = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) continue;
        covered++;
        lit += +(data[i] > 127);
      }
      return lit / covered;
    });
}

test("Invert gives the negative, and Reset takes it back", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  // A sunset at night: few dots are lit.
  const lit = await litShare(page);
  expect(lit).toBeLessThan(0.45);
  const original = await canvasPrint(page);

  await pressFold(page, "More filters");
  const invert = page.getByRole("checkbox", { name: "Invert" });
  await expect(invert).not.toBeChecked();
  await invert.click();
  await expect(invert).toBeChecked();
  // The dots that were dark are the lit ones now.
  await expect
    .poll(async () => Math.abs((await litShare(page)) - (1 - lit)), {
      message: "the negative",
    })
    .toBeLessThan(0.03);

  // The link carries it.
  await page.getByRole("button", { name: "Share settings" }).click();
  const link = await page.getByLabel("Settings link").inputValue();
  const code = new URL(link).searchParams.get("s")!;
  expect(JSON.parse(Buffer.from(code, "base64url").toString())).toEqual({
    v: 1,
    // At the size the image opened at.
    scale: null,
    invert: true,
  });
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(invert).not.toBeChecked();
  await expect.poll(() => canvasPrint(page)).toBe(original);
});

test("a settings link opens the negative, the edges, RGB and the knockout", async ({
  page,
}) => {
  const code = Buffer.from(
    JSON.stringify({
      v: 1,
      invert: true,
      filters: { edges: 0.6 },
      color: { mode: "rgb" },
      knockout: { enabled: true, color: "#102030", tolerance: 22, feather: 35 },
    }),
  ).toString("base64url");
  await page.goto(`/editor?sample=1&s=${code}`);
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  await expect(
    page.getByRole("button", { name: "RGB", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  // What a fold hides, it still tells.
  await expect(
    page.locator("summary", { hasText: "More options for color" }),
  ).toContainText("1 changed");
  await pressFold(page, "More options for color");
  await expect(
    page.getByRole("checkbox", { name: "Knock out a color" }),
  ).toBeChecked();
  await expect(page.getByLabel("Color to knock out")).toHaveValue("#102030");
  await expect(page.getByRole("slider", { name: "Tolerance" })).toHaveAttribute(
    "aria-valuetext",
    "22%",
  );
  await expect(page.getByRole("slider", { name: "Feather" })).toHaveAttribute(
    "aria-valuetext",
    "35%",
  );
  await expect(
    page.locator("summary", { hasText: "More filters" }),
  ).toContainText("2 changed");
  await pressFold(page, "More filters");
  await expect(page.getByRole("checkbox", { name: "Invert" })).toBeChecked();
  await expect(page.getByRole("slider", { name: "Edges" })).toHaveAttribute(
    "aria-valuetext",
    "0.60",
  );
  // Three lights, each on or off, where 1-bit has two colors.
  await expect
    .poll(async () => (await canvasColors(page)).length)
    .toBeGreaterThan(2);
});

test("every dot color control changes the image, and bands can't cross", async ({
  page,
}) => {
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  const shadows = page.getByRole("slider", { name: "Shadows" });
  const midtones = page.getByRole("slider", { name: "Midtones" });
  const changes = async (action: () => Promise<void>, what: string) => {
    const before = await canvasPrint(page);
    await action();
    await expect
      .poll(() => canvasPrint(page), { message: `${what} changes the image` })
      .not.toBe(before);
  };
  const pickColor = (label: string, color: string) =>
    page.getByLabel(label, { exact: true }).fill(color);
  const chooseCount = (count: string) =>
    page
      .getByRole("group", { name: "Dot colors" })
      .getByRole("button", { name: count })
      .click();

  await changes(() => pickColor("Dots", "#ffd54f"), "Dots");
  await changes(() => chooseCount("3 colors"), "3 colors");
  // The one color there was is the lightest of the three.
  await expect(
    page.getByLabel("Highlights color", { exact: true }),
  ).toHaveValue("#ffd54f");
  await changes(() => pickColor("Highlights color", "#ffb300"), "Highlights");
  await changes(async () => {
    await midtones.focus();
    await page.keyboard.press("PageUp");
  }, "Midtones range");
  await changes(async () => {
    await shadows.focus();
    await page.keyboard.press("PageDown");
  }, "Shadows range");
  await changes(() => pickColor("Midtones color", "#43a047"), "Midtones color");
  await changes(() => pickColor("Shadows color", "#8e24aa"), "Shadows color");
  await changes(() => pickColor("Background", "#263238"), "Background");

  // A background lighter than the dots turns them into ink.
  const background = page.getByLabel("Background", { exact: true });
  await expect(background).toHaveAccessibleDescription(/mark the light areas/);
  await changes(() => pickColor("Background", "#f4efe6"), "Light background");
  await expect(background).toHaveAccessibleDescription(/like ink/);

  // Shadows stop one step below midtones, and the other way around.
  await shadows.focus();
  await page.keyboard.press("End");
  const midValue = Number(await midtones.getAttribute("aria-valuenow"));
  await expect(shadows).toHaveAttribute("aria-valuenow", String(midValue - 1));
  await page.keyboard.press("Home");
  await midtones.focus();
  await page.keyboard.press("Home");
  await expect(midtones).toHaveAttribute("aria-valuenow", "1");

  // Ranges set with two colors are put in order when a third comes in.
  await chooseCount("2 colors");
  await midtones.focus();
  await page.keyboard.press("Home");
  await expect(midtones).toHaveAttribute("aria-valuenow", "0");
  await chooseCount("3 colors");
  await expect(midtones).toHaveAttribute("aria-valuenow", "1");
  await expect(shadows).toHaveAttribute("aria-valuenow", "0");
});

test("the render worker starts with the first image, not on content pages", async ({
  page,
}) => {
  await page.goto("/algorithms");
  await page.waitForLoadState("networkidle");
  expect(page.workers()).toHaveLength(0);

  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  expect(page.workers().length).toBeGreaterThan(0);
});

test("on a phone the canvas stays in view while the controls scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const workspace = page.getByRole("region", {
    name: "Image editor workspace",
  });
  const position = () =>
    workspace.evaluate((el) => getComputedStyle(el).position);
  // Empty, it scrolls away like the rest: there is nothing to keep in view.
  await page.goto("/editor");
  expect(await position()).toBe("relative");

  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );

  expect(await position()).toBe("sticky");
  // One section at a time on a phone: the filters are under Adjust.
  await page.getByRole("tab", { name: "Adjust" }).click();
  await pressFold(page, "More filters");
  await page.getByRole("slider", { name: "Blur" }).scrollIntoViewIfNeeded();
  await expect(
    page.getByRole("application", { name: "Processed image canvas" }),
  ).toBeInViewport();
});

test("the less used controls fold away and say how many are changed", async ({
  page,
}) => {
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  await expect(page.getByRole("slider", { name: "Contrast" })).toBeVisible();
  const fold = (title: string) => page.locator("summary", { hasText: title });
  const control = {
    blur: page.getByRole("slider", { name: "Blur" }),
    invert: page.getByRole("checkbox", { name: "Invert" }),
    raster: page.getByRole("button", { name: "Raster" }),
    linear: page.getByRole("checkbox", { name: "Linear light" }),
    knockout: page.getByRole("checkbox", { name: "Knock out a color" }),
    mirror: page.getByRole("button", { name: "Mirror" }),
    print: page.getByRole("checkbox", { name: "Print size" }),
  };
  const folds = [
    ["More filters", [control.blur, control.invert]],
    ["More options for the dither", [control.raster, control.linear]],
    ["More options for color", [control.knockout]],
    ["Tile and print size", [control.mirror, control.print]],
  ] as const;

  for (const [title, controls] of folds) {
    await expect(fold(title)).not.toContainText("changed");
    for (const hidden of controls) await expect(hidden).toBeHidden();
    // Opened from the keyboard as well as with a click.
    await fold(title).focus();
    await page.keyboard.press("Enter");
    for (const [index, shown] of controls.entries()) {
      await expect(shown).toBeVisible();
      if (shown === control.blur) {
        await shown.focus();
        await page.keyboard.press("PageUp");
      } else await shown.click();
      await expect(fold(title)).toContainText(`${index + 1} changed`);
    }
    await fold(title).click();
    for (const hidden of controls) await expect(hidden).toBeHidden();
    await expect(fold(title)).toContainText(`${controls.length} changed`);
  }

  // Reset takes the settings back; the print size belongs to the document.
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  for (const [title] of folds.slice(0, 3)) {
    await expect(fold(title)).not.toContainText("changed");
  }
  await expect(fold("Tile and print size")).toContainText("1 changed");
});

test("a phone's tab has the name of the section it shows", async ({ page }) => {
  await page.goto("/editor?sample=1");
  const panel = page.getByRole("region", { name: "Control panel" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(panel).toBeVisible();
  const headings = await panel
    .getByRole("heading", { level: 3 })
    .allInnerTexts();
  expect(headings).toEqual(["Looks", "Dither", "Adjust", "Color", "Size"]);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(panel.getByRole("tab")).toHaveText(headings);
  for (const name of headings) {
    await panel.getByRole("tab", { name }).click();
    await expect(panel.getByRole("tabpanel")).toHaveCount(1);
    await expect(panel.getByRole("tabpanel", { name })).toBeVisible();
  }
});

test("an image dropped anywhere on the empty canvas area loads", async ({
  page,
}) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  const dataTransfer = await page.evaluateHandle((base64) => {
    const data = new DataTransfer();
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    data.items.add(new File([bytes], "dropped.png", { type: "image/png" }));
    return data;
  }, PNG_BASE64);

  // Images are scaled down to 2000 px, and the frame says so up front.
  await expect(page.locator("#image-upload-limit")).toContainText(
    "Max 2000 px",
  );

  // Away from the button: the formats readout along the bottom of the frame.
  const outside = page.locator("#image-upload-description");
  await outside.dispatchEvent("dragenter", { dataTransfer });
  await outside.dispatchEvent("drop", { dataTransfer });
  await expect(
    page.getByRole("application", { name: "Processed image canvas" }),
  ).toBeVisible();
});

test("an image loaded with a pending preset renders once", async ({ page }) => {
  // Counts the render requests the editor sends its worker.
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    (window as unknown as { renders: number }).renders = 0;
    Worker.prototype.postMessage = function (
      this: Worker,
      ...args: Parameters<Worker["postMessage"]>
    ) {
      if ((args[0] as { type?: string })?.type === "render") {
        (window as unknown as { renders: number }).renders += 1;
      }
      return post.apply(this, args);
    } as Worker["postMessage"];
  });
  await page.goto("/editor?preset=pixel-art");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /^Earthrise/ }).click();
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("128");
  expect(
    await page.evaluate(
      () => (window as unknown as { renders: number }).renders,
    ),
  ).toBe(1);
});

/** Records the messages the editor sends its render worker. */
async function watchWorker(page: Page) {
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    const log: { type: string; frames?: number }[] = [];
    (window as unknown as { workerLog: typeof log }).workerLog = log;
    Worker.prototype.postMessage = function (
      this: Worker,
      ...args: Parameters<Worker["postMessage"]>
    ) {
      const message = args[0] as { type?: string; frames?: unknown[] };
      if (message?.type) {
        log.push({ type: message.type, frames: message.frames?.length });
      }
      return post.apply(this, args);
    } as Worker["postMessage"];
  });
  return () =>
    page.evaluate(
      () =>
        (
          window as unknown as {
            workerLog: { type: string; frames?: number }[];
          }
        ).workerLog,
    );
}

test("discarding the image frees the worker's copy of it", async ({ page }) => {
  const workerLog = await watchWorker(page);
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  await page.getByRole("button", { name: "Image menu" }).click();
  await page.getByRole("button", { name: "Discard image…" }).click();
  await page
    .getByRole("alertdialog", { name: "Discard image?" })
    .getByRole("button", { name: "Discard", exact: true })
    .click();
  await expect
    .poll(async () =>
      (await workerLog()).filter(({ type }) =>
        ["source", "drop"].includes(type),
      ),
    )
    .toEqual([
      { type: "source", frames: 1 },
      { type: "drop" },
      { type: "source", frames: 0 },
    ]);
});

test("dragging a slider previews the image, and letting go renders it", async ({
  page,
}) => {
  const workerLog = await watchWorker(page);
  await page.goto("/editor?sample=1");
  const live = page.locator('[aria-live="polite"]');
  await expect(live).toContainText("Rendered image is ready");
  const sent = async () => (await workerLog()).map(({ type }) => type);
  const start = (await sent()).length;
  const since = async () => (await sent()).slice(start);

  const contrast = page.getByRole("slider", { name: "Contrast" });
  await contrast.scrollIntoViewIfNeeded();
  const box = (await contrast.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width / 2, y);
  await page.mouse.down();
  for (let step = 1; step <= 12; step++) {
    await page.mouse.move(box.x + box.width / 2 + step * 6, y);
  }
  // Quick previews while the thumb moves; the full render waits.
  await expect.poll(since).toContain("preview");
  expect(await since()).not.toContain("render");

  await page.mouse.up();
  await expect.poll(since).toContain("render");
  await expect(live).toContainText("Rendered image is ready");
});

test("saving waits for the render of the latest settings", async ({ page }) => {
  // Holds back every render after the first one until released.
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    const state = window as unknown as { held: (() => void)[] };
    state.held = [];
    let renders = 0;
    Worker.prototype.postMessage = function (
      this: Worker,
      ...args: Parameters<Worker["postMessage"]>
    ) {
      if ((args[0] as { type?: string })?.type === "render" && ++renders > 1) {
        state.held.push(() => post.apply(this, args));
        return;
      }
      return post.apply(this, args);
    } as Worker["postMessage"];
  });
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );

  // The previous result stays on screen while the new one renders; it must
  // not be saved under the new settings.
  await page.getByRole("slider", { name: "Error diffusion" }).focus();
  await page.keyboard.press("ArrowLeft");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await expect(
    dialog.getByRole("button", { name: "Rendering…" }),
  ).toBeDisabled();

  await page.evaluate(() =>
    (window as unknown as { held: (() => void)[] }).held.forEach((send) =>
      send(),
    ),
  );
  await expect(dialog.getByRole("button", { name: "Save PNG" })).toBeEnabled();
});

test("a failed render leaves nothing to save", async ({ page }) => {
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
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );

  await page.getByRole("slider", { name: "Error diffusion" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(
    page.getByRole("alert").filter({ hasText: "Rendering failed" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await expect(
    dialog.getByRole("button", { name: "Render failed" }),
  ).toBeDisabled();

  // Dismissing the message doesn't make it render.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Dismiss" }).click();
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await expect(
    dialog.getByRole("button", { name: "Render failed" }),
  ).toBeDisabled();
});

test("a slider dragged back where it started leaves the result current", async ({
  page,
}) => {
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  const slider = page.getByRole("slider", { name: "Error diffusion" });
  await expect(slider).toHaveAttribute("aria-valuenow", "1");
  const box = await slider.boundingBox();
  if (!box) throw new Error("No slider thumb");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 80, y, { steps: 5 });
  await expect(slider).not.toHaveAttribute("aria-valuenow", "1");
  // Back against the end stop, the value it started at: nothing commits.
  await page.mouse.move(x + 200, y, { steps: 5 });
  await page.mouse.up();
  await expect(slider).toHaveAttribute("aria-valuenow", "1");

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await expect(dialog.getByRole("button", { name: "Save PNG" })).toBeEnabled();
  expect(await asksBeforeLeaving(page)).toBe(false);
});

/** Whether leaving the page now would ask first (a beforeunload handler). */
function asksBeforeLeaving(page: Page) {
  return page.evaluate(() => {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  });
}

test("asks before leaving only with unsaved work", async ({ page }) => {
  const live = page.locator('[aria-live="polite"]');
  // An untouched sample has nothing to lose.
  await page.goto("/editor?sample=1");
  await expect(live).toContainText("Rendered image is ready");
  expect(await asksBeforeLeaving(page)).toBe(false);

  // An adjustment has, until it is saved.
  await page.getByRole("slider", { name: "Error diffusion" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => asksBeforeLeaving(page)).toBe(true);
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: /^1x,/ }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save PNG" }).click();
  await download;
  await expect.poll(() => asksBeforeLeaving(page)).toBe(false);
});

test("your own image counts as unsaved work", async ({ page }) => {
  await page.goto("/editor");
  await upload(page);
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  expect(await asksBeforeLeaving(page)).toBe(true);
});

test("one top bar on every page marks where you are", async ({ page }) => {
  const primary = page.getByRole("navigation", { name: "Primary" });

  await page.goto("/editor");
  await expect(primary.getByRole("link", { name: "Editor" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await primary.getByRole("link", { name: "Algorithms" }).click();
  await expect(page).toHaveURL(/\/algorithms$/);
  await expect(
    primary.getByRole("link", { name: "Algorithms" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    primary.getByRole("link", { name: "Editor" }),
  ).not.toHaveAttribute("aria-current");
  await primary.getByRole("link", { name: "Palettes" }).click();
  await expect(page).toHaveURL(/\/palettes$/);
  await expect(primary.getByRole("link", { name: "Palettes" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await page.getByRole("link", { name: "PixelSynth home" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("presets apply a look in one step that undo takes back", async ({
  page,
}) => {
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  const gameBoy = page.getByRole("button", { name: "Game Boy", exact: true });
  await gameBoy.click();
  await expect(gameBoy).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Bayer 4×4",
  );
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "Game Boy",
  );
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Floyd–Steinberg",
  );

  // A look of your own, saved in this browser, joins the others and comes
  // back after a reload.
  await page.getByRole("button", { name: "Save look" }).click();
  await page.getByLabel("Look name").fill("Mine");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Mine saved." }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  const mine = page.getByRole("button", { name: "Mine", exact: true });
  await expect(mine).toHaveAttribute("aria-pressed", "true");

  // Only the Save look menu deletes it: the focus stays there, and the toast
  // brings it back.
  const remove = page.getByRole("button", { name: "Delete Mine" });
  await expect(remove).toHaveCount(0);
  await page.getByRole("button", { name: "Save look" }).click();
  const menu = page.getByRole("dialog", { name: "Save look" });
  await expect(menu).toContainText("1 of 2");
  await remove.click();
  await expect(mine).toHaveCount(0);
  await expect(menu.getByLabel("Look name")).toBeFocused();
  await page
    .getByRole("status")
    .filter({ hasText: "Mine deleted." })
    .getByRole("button", { name: "Undo" })
    .click();
  await expect(mine).toHaveAttribute("aria-pressed", "true");
});

test("the panel holds five looks: a full set loses none to a new one", async ({
  page,
}) => {
  // As many of the visitor's own as go with the panel's three.
  await page.addInitScript(() => {
    const looks = ["First", "Second"].map((name) => ({
      id: name,
      name,
      code: "x",
    }));
    localStorage.setItem("pixelsynth:presets", JSON.stringify(looks));
  });
  const saved = () =>
    page.evaluate(() =>
      (
        JSON.parse(localStorage.getItem("pixelsynth:presets")!) as {
          name: string;
        }[]
      ).map(({ name }) => name),
    );
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  const looks = page.locator("#panel-looks li");
  await expect(looks.getByRole("button")).toHaveText([
    "Pixel art",
    "Game Boy",
    "Newsprint",
    "First",
    "Second",
  ]);

  await page.getByRole("button", { name: "Save look" }).click();
  const menu = page.getByRole("dialog", { name: "Save look" });
  await expect(menu).toContainText("2 of 2");
  await menu.getByLabel("Look name").fill("Mine");
  await menu.getByRole("button", { name: "Save", exact: true }).click();
  await expect(menu.getByRole("status")).toHaveText(
    "You can keep 2 looks of your own. Delete one to save another.",
  );
  await expect(menu.getByLabel("Look name")).toHaveValue("Mine");
  expect(await saved()).toEqual(["First", "Second"]);

  // One deleted makes room, and can come back until another takes its place.
  await menu.getByRole("button", { name: "Delete First" }).click();
  await expect(
    menu.getByRole("button", { name: "Delete Second" }),
  ).toBeFocused();
  const toast = page.getByRole("status").filter({ hasText: "First deleted." });
  await expect(toast.getByRole("button", { name: "Undo" })).toBeVisible();
  await menu.getByRole("button", { name: "Save", exact: true }).click();
  await expect(menu.getByRole("status")).toHaveText("Mine saved.");
  await expect(toast).toHaveCount(0);
  expect(await saved()).toEqual(["Mine", "Second"]);
  await expect(looks).toHaveCount(5);
});

test("Knoll and Yliluoma say when they come down to their Bayer matrix", async ({
  page,
}) => {
  await page.goto("/editor?sample=1&algorithm=yliluoma");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  const hint = page.getByText("Yliluoma mixes palette colors");
  await expect(hint).toContainText(
    "in 1-bit it gives the same result as Bayer 8×8",
  );
  await expect(
    page.getByRole("combobox", { name: "Algorithm" }),
  ).toHaveAccessibleDescription(/Bayer 8×8/);

  // With colors to mix, the hint goes.
  await page.getByRole("button", { name: "Use PICO-8" }).click();
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "PICO-8",
  );
  await expect(hint).toBeHidden();

  // Matched by brightness, there is nothing to mix again.
  await page.getByRole("button", { name: "Brightness", exact: true }).click();
  await expect(hint).toContainText("matched by brightness");
  await page.getByRole("button", { name: "Match by color" }).click();
  await expect(hint).toBeHidden();
});

test("the control panel waits for an image, then slides in", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  const toggle = page.getByRole("button", { name: "Control panel" });
  const panel = page.getByRole("region", { name: "Control panel" });
  const workspace = page.getByRole("region", {
    name: "Image editor workspace",
  });
  const width = async () => (await workspace.boundingBox())!.width;
  /** The transitions the panel runs, from here on. */
  const slides = () =>
    page.evaluate(() => {
      const panel = document.getElementById("control-panel")!;
      const seen: string[] = [];
      panel.addEventListener("transitionrun", (event) => {
        if (event.target === panel) seen.push(event.propertyName);
      });
      Object.assign(window, { seen });
    });
  const seen = () =>
    page.evaluate(() => (window as unknown as { seen: string[] }).seen);

  // Nothing to adjust yet: the start has the whole page, and no more.
  await expect(panel).toBeHidden();
  await expect(toggle).toBeDisabled();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("ControlOrMeta+Backslash");
  await expect(panel).toBeHidden();
  expect(await width()).toBe(1280);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    1280,
  );

  await slides();
  await page.getByRole("button", { name: /^Earthrise/ }).click();
  await expect(panel).toBeVisible();
  await expect(toggle).toBeEnabled();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect.poll(width).toBe(920);
  expect(await seen()).toContain("margin-right");

  // Back from another page, the image is still open: so is the panel.
  await page.getByRole("link", { name: "Algorithms", exact: true }).click();
  await expect(page).toHaveURL(/\/algorithms$/);
  await page.getByRole("link", { name: "Editor", exact: true }).click();
  await expect(panel).toBeVisible();
  expect(await width()).toBe(920);

  // It goes with the image.
  await page.getByRole("button", { name: /^Image menu/ }).click();
  await page.getByRole("button", { name: "Discard image" }).click();
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  await expect(panel).toBeHidden();
  await expect(toggle).toBeDisabled();
  await expect.poll(width).toBe(1280);
});

test("a phone shows the image and its adjustments at once", async ({
  page,
}) => {
  // An iPhone 15 with Safari's bars.
  await page.setViewportSize({ width: 393, height: 659 });
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  // Without an image, the start alone.
  await expect(page.getByRole("tablist")).toBeHidden();
  await page.getByRole("button", { name: /^Earthrise/ }).click();
  await page.getByRole("tab", { name: "Adjust" }).click();

  const inSight = [
    page.getByRole("application"),
    page.getByRole("button", { name: /^Zoom: / }),
    page.getByRole("tablist"),
    page.getByRole("slider", { name: "Contrast" }),
    page.getByRole("slider", { name: "Brightness" }),
    page.getByRole("slider", { name: "Gamma" }),
    page.locator("summary", { hasText: "More filters" }),
  ];
  for (const locator of inSight) {
    await expect(locator).toBeInViewport({ ratio: 1 });
  }
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("the control panel can go for a wider view, on wide screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  const toggle = page.getByRole("button", { name: "Control panel" });
  const panel = page.getByRole("region", { name: "Control panel" });
  const workspace = page.getByRole("region", {
    name: "Image editor workspace",
  });
  const before = (await workspace.boundingBox())!.width;

  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toBeHidden();
  expect((await workspace.boundingBox())!.width).toBeGreaterThan(before);

  // The shortcut brings it back; hiding it from inside, focus goes to the
  // toggle instead of the page.
  await page.keyboard.press("ControlOrMeta+Backslash");
  await expect(panel).toBeVisible();
  await page.getByRole("combobox", { name: "Algorithm" }).focus();
  await page.keyboard.press("ControlOrMeta+Backslash");
  await expect(panel).toBeHidden();
  await expect(toggle).toBeFocused();

  // Below lg the panel sits under the image, in tabs, and stays.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(toggle).toBeHidden();
  await expect(panel).toBeVisible();
});

test("the control panel takes its open menu along", async ({ page }) => {
  await page.goto("/editor?sample=1");
  const panel = page.getByRole("region", { name: "Control panel" });
  const toggle = page.locator("#control-panel-toggle");

  // The menus are drawn apart from the panel: left open, one would hang at
  // the edge of the screen.
  await pressFold(page, "More options for the dither");
  for (const [button, menu] of [
    ["Save look", "Save look"],
    ["About linear light", "Linear light"],
  ]) {
    await panel.getByRole("button", { name: button }).click();
    const dialog = page.getByRole("dialog", { name: menu });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("ControlOrMeta+\\");
    await expect(panel).toBeHidden();
    await expect(dialog).toHaveCount(0);
    await expect(toggle).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(panel).toBeVisible();
    await expect(dialog).toHaveCount(0);
  }

  // A list keeps the keyboard until it closes, as the browser's own do.
  await panel.getByRole("combobox", { name: "Algorithm" }).click();
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+\\");
  await expect(page.getByRole("listbox")).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await page.keyboard.press("ControlOrMeta+\\");
  await expect(panel).toBeHidden();
});

test("the control panel slides, the image keeping up in every frame", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/editor?sample=1");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );

  /**
   * Presses the toggle and stops the slide halfway: how long it lasts, how
   * wide the image's side is then, whether the panel shows, and how many
   * frames painted the canvas at a size that was not its own (stretched).
   */
  const halfway = () =>
    page.evaluate(async () => {
      const panel = document.getElementById("control-panel")!;
      const canvas = document.querySelector<HTMLCanvasElement>(
        "#editor-canvas canvas",
      )!;
      const frame = () => new Promise(requestAnimationFrame);
      // Told after the editor's own observer, before the browser paints.
      let sizes = 0;
      let stretched = 0;
      const observer = new ResizeObserver(() => {
        sizes++;
        if (canvas.width !== canvas.clientWidth) stretched++;
      });
      observer.observe(canvas);
      await frame();
      await frame();
      sizes = 0;
      document.getElementById("control-panel-toggle")!.click();
      await frame();
      const slide = panel.getAnimations();
      for (const animation of slide) {
        animation.pause();
        animation.currentTime = 150;
      }
      await frame();
      await frame();
      const half = {
        // In ms: with less motion a transition still runs, for no time.
        lasts: Math.max(
          0,
          ...slide.map((animation) =>
            Number(animation.effect!.getComputedTiming().duration),
          ),
        ),
        width: canvas.clientWidth,
        visible: getComputedStyle(panel).visibility === "visible",
      };
      for (const animation of slide) animation.finish();
      await frame();
      await frame();
      observer.disconnect();
      return { ...half, resized: sizes > 0, stretched };
    });

  const moving = { lasts: 300, visible: true, resized: true, stretched: 0 };
  const out = await halfway();
  expect(out).toMatchObject(moving);
  const panel = page.getByRole("region", { name: "Control panel" });
  await expect(panel).toBeHidden();
  const back = await halfway();
  expect(back).toMatchObject(moving);
  await expect(panel).toBeVisible();
  // 1280 wide with the panel out, 920 with it in: each way is between them.
  for (const { width } of [out, back]) {
    expect(width).toBeGreaterThan(920);
    expect(width).toBeLessThan(1280);
  }

  // With less motion, it goes at once.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const cut = await halfway();
  expect(cut.lasts).toBeLessThan(1);
  expect(cut).toMatchObject({ width: 1280, stretched: 0 });
  await expect(panel).toBeHidden();
});
