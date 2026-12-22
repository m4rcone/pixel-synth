import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { canvasColors, canvasPrint, pressFold, WHOLE_IMAGE } from "./helpers";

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
  const dialog = page.getByRole("dialog", { name: "Export" });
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
  const dialog = page.getByRole("dialog", { name: "Export" });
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
  await dialog.getByRole("button", { name: "Ink", exact: true }).click();
  await dialog.getByRole("button", { name: /^1x,/ }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save plates" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("Shirt.zip");
  const names = zipNames(readFileSync(await file.path()));
  expect(names).toHaveLength(5);
  expect(names[4]).toBe("Shirt-4-9bbc0f.png");
});

test("the plates listed are the ones the ZIP has", async ({ page }) => {
  // A gray sphere: it uses a few of PICO-8's colors.
  await page.goto("/editor?palette=pico8");
  await page
    .locator("#image-upload")
    .setInputFiles("tests/fixtures/sphere-250.png");
  await expect(live(page)).toContainText("Rendered image is ready");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: "Plates", exact: true }).click();
  /** The colors listed by name, and those counted ("+4 more"). */
  const listed = async () => {
    const items = await dialog
      .getByRole("list", { name: "Plates" })
      .getByRole("listitem")
      .allTextContents();
    const more = /^\+(\d+) more$/.exec(items.at(-1)!);
    return more ? items.length - 1 + Number(more[1]) : items.length;
  };
  // The palette's 16 colors, but the paper's: until the used ones are known.
  await expect.poll(listed).toBeLessThan(15);

  await dialog.getByRole("button", { name: /^1x,/ }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save plates" }).click();
  const names = zipNames(readFileSync(await (await download).path()));
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await dialog.getByRole("button", { name: "Plates", exact: true }).click();
  await expect.poll(listed).toBe(names.length - 1);
});

test("an export size that no longer fits gives way to one that does", async ({
  page,
}) => {
  await openSample(page, `&${WHOLE_IMAGE}`);
  await page.getByRole("button", { name: "Pixel art", exact: true }).click();
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("136");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  const largest = dialog.getByRole("button", { name: /^8x,/ });
  await largest.click();
  await expect(largest).toHaveAttribute("aria-pressed", "true");

  // Undone with the dialog open, the image is 1800 × 1200 again: eight times
  // that is past what browsers draw.
  await page.keyboard.press("ControlOrMeta+z");
  await expect(largest).toBeDisabled();
  await expect(largest).toHaveAttribute("aria-pressed", "false");
  await expect(
    dialog.getByRole("button", { name: /^1x, 1800 by 1200 pixels/ }),
  ).toHaveAttribute("aria-pressed", "true");
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: /^Save PNG/ }).click();
  const png = readFileSync(await (await download).path());
  expect(png.readUInt32BE(16)).toBe(1800);
});

test("a print size gives exports their density", async ({ page }) => {
  await openSample(page, `&${WHOLE_IMAGE}`);
  await pressFold(page, "Tile and print size");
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
  const dialog = page.getByRole("dialog", { name: "Export" });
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
  const dialog = page.getByRole("dialog", { name: "Export" });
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
  await pressFold(page, "Tile and print size");
  await page.getByRole("checkbox", { name: "Print size" }).click();
  await page.getByRole("button", { name: "in", exact: true }).click();
  const width = page.getByRole("spinbutton", { name: "Width" });
  await width.fill("10");
  await width.press("Enter");
  // 84 pixels per inch, cells 8 pixels apart.
  await expect(page.getByText("10.5 LPI at 10 in wide")).toBeVisible();
});

/** An SVG file as the page's own parser reads it. */
async function readSvg(page: Page, text: string) {
  return page.evaluate((source) => {
    const document = new DOMParser().parseFromString(source, "image/svg+xml");
    const svg = document.documentElement;
    return {
      error: document.querySelector("parsererror")?.textContent ?? null,
      root: svg.localName,
      width: svg.getAttribute("width"),
      height: svg.getAttribute("height"),
      viewBox: svg.getAttribute("viewBox"),
      layers: [...svg.querySelectorAll(":scope > g")].map((layer) => ({
        id: layer.id,
        fill: layer.getAttribute("fill"),
        blend: (layer as SVGGElement).style.mixBlendMode,
        shapes: layer.querySelectorAll("path, rect").length,
      })),
    };
  }, text);
}

test("an SVG has a layer per ink and opens at the print size", async ({
  page,
}) => {
  await openSample(page, "&algorithm=halftone");
  await page.getByRole("button", { name: "CMYK", exact: true }).click();
  await expect(live(page)).toContainText("Rendered image is ready");
  await pressFold(page, "Tile and print size");
  await page.getByRole("checkbox", { name: "Print size" }).click();
  await page.getByRole("button", { name: "in", exact: true }).click();
  const width = page.getByRole("spinbutton", { name: "Width" });
  await width.fill("12");
  await width.press("Enter");

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: "SVG", exact: true }).click();
  // A vector has no pixels to enlarge.
  await expect(dialog.getByRole("group", { name: "Size" })).toHaveCount(0);
  await expect(
    dialog.getByText(/smooth outlines, sharp at any size/),
  ).toBeVisible();
  await expect(dialog.getByText(/Opens at 12 × 8 in/)).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Copy" })).toHaveCount(0);

  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save SVG" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("synthwave-sunset-halftone-cmyk.svg");
  const svg = await readSvg(page, readFileSync(await file.path(), "utf8"));
  expect(svg).toEqual({
    error: null,
    root: "svg",
    width: "12in",
    height: "8in",
    viewBox: "0 0 840 560",
    layers: [
      { id: "paper-ffffff", fill: "#ffffff", blend: "", shapes: 1 },
      {
        id: "ink-1-cyan-00aeef",
        fill: "#00aeef",
        blend: "multiply",
        shapes: 1,
      },
      {
        id: "ink-2-magenta-ec008c",
        fill: "#ec008c",
        blend: "multiply",
        shapes: 1,
      },
      {
        id: "ink-3-yellow-fff200",
        fill: "#fff200",
        blend: "multiply",
        shapes: 1,
      },
      {
        id: "ink-4-black-231f20",
        fill: "#231f20",
        blend: "multiply",
        shapes: 1,
      },
    ],
  });
});

test("a dither saves as an SVG of its pixels, and plates as SVGs", async ({
  page,
}) => {
  await openSample(page, `&palette=gameboy&${WHOLE_IMAGE}`);
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: "SVG", exact: true }).click();
  await expect(
    dialog.getByText(/Every pixel is drawn as a square/),
  ).toBeVisible();
  await expect(dialog.getByText(/makes a heavy file/)).toBeVisible();

  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save SVG" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe(
    "synthwave-sunset-floyd-steinberg-gameboy.svg",
  );
  const svg = await readSvg(page, readFileSync(await file.path(), "utf8"));
  expect(svg.error).toBeNull();
  expect([svg.width, svg.height, svg.viewBox]).toEqual([
    "1800",
    "1200",
    "0 0 1800 1200",
  ]);
  expect(svg.layers.map(({ id }) => id)).toEqual([
    "paper-9bbc0f",
    "ink-1-0f380f",
    "ink-2-306230",
    "ink-3-8bac0f",
  ]);

  await page.getByRole("button", { name: "Export", exact: true }).click();
  await dialog.getByRole("button", { name: "Plates", exact: true }).click();
  await dialog
    .getByRole("group", { name: "Files" })
    .getByRole("button", { name: "SVG" })
    .click();
  await expect(dialog.getByRole("group", { name: "Size" })).toHaveCount(0);
  const zipped = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save plates" }).click();
  const zip = await zipped;
  expect(zip.suggestedFilename()).toBe(
    "synthwave-sunset-floyd-steinberg-gameboy-plates.zip",
  );
  expect(zipNames(readFileSync(await zip.path()))).toEqual([
    "synthwave-sunset-floyd-steinberg-gameboy-composite.svg",
    "synthwave-sunset-floyd-steinberg-gameboy-1-0f380f.svg",
    "synthwave-sunset-floyd-steinberg-gameboy-2-306230.svg",
    "synthwave-sunset-floyd-steinberg-gameboy-3-8bac0f.svg",
  ]);
});

test("the print size stays for the next image", async ({ page }) => {
  await openSample(page);
  const print = page.getByRole("checkbox", { name: "Print size" });
  const width = page.getByRole("spinbutton", { name: "Width" });
  await pressFold(page, "Tile and print size");
  await print.click();
  await width.fill("7");
  await width.press("Enter");
  await expect(page.getByText("one pixel is 0.21 mm")).toBeVisible();

  await page.getByRole("button", { name: /^Image menu/ }).click();
  await page.getByRole("button", { name: "Discard image…" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Discard" })
    .click();
  await expect(print).toBeHidden();

  // The next one prints as wide, with pixels of its own.
  await page.getByRole("button", { name: /^Earthrise/ }).click();
  await expect(print).toBeChecked();
  await expect(width).toHaveValue("7");
  await expect(page.getByText("one pixel is 0.37 mm")).toBeVisible();
});

test("the print controls and the plates dialog have no axe violations", async ({
  page,
}) => {
  // Popovers appear at rest, so contrast is measured on their final colors.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSample(page, "&palette=pico8");
  await pressFold(page, "Tile and print size");
  await page.getByRole("checkbox", { name: "Print size" }).click();
  await expectNoAccessibilityViolations(page);

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: "Plates", exact: true }).click();
  await expect(dialog.getByRole("list", { name: "Plates" })).toBeVisible();
  await expectNoAccessibilityViolations(page);
  await dialog
    .getByRole("button", { name: "SVG", exact: true })
    .first()
    .click();
  await expect(dialog.getByRole("button", { name: "Save SVG" })).toBeVisible();
  await expectNoAccessibilityViolations(page);
});

/** How opaque the canvas is at its corner: 0 where the mat shows. */
function cornerAlpha(page: Page) {
  return page
    .getByRole("application")
    .locator("canvas")
    .evaluate(
      (canvas: HTMLCanvasElement) =>
        canvas.getContext("2d")!.getImageData(2, 2, 1, 1).data[3],
    );
}

test("misregistration prints the inks off their places, where there are several", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSample(page);
  const slider = page.getByRole("slider", { name: "Misregistration" });
  // One dot color has nothing to be out of register with.
  await expect(slider).toHaveCount(0);

  const mono = await canvasPrint(page);
  await page.getByRole("button", { name: "CMYK", exact: true }).click();
  await expect(slider).toHaveAttribute("aria-valuetext", "0 px");
  // In register there are no directions to draw.
  await expect(page.getByRole("button", { name: "Reroll" })).toHaveCount(0);
  await expect
    .poll(() => canvasPrint(page), { message: "CMYK renders" })
    .not.toBe(mono);
  const registered = await canvasPrint(page);

  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "3 px");
  await expect
    .poll(() => canvasPrint(page), { message: "the inks move apart" })
    .not.toBe(registered);
  await expectNoAccessibilityViolations(page);

  // The seed draws the directions: another one, other directions (a few
  // tries, since two seeds can round to the same pixels).
  const seed = page.getByRole("status", { name: "Seed" });
  const reroll = page.getByRole("button", { name: "Reroll" });
  await expect(async () => {
    const before = await canvasPrint(page);
    const drawn = (await seed.textContent()) ?? "";
    await reroll.click();
    await expect(seed).not.toHaveText(drawn);
    await expect
      .poll(() => canvasPrint(page), { timeout: 2000 })
      .not.toBe(before);
  }).toPass();

  // What goes to the press stays in register, and says so.
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await expect(dialog).not.toContainText("misregistration");
  await dialog.getByRole("button", { name: "Plates", exact: true }).click();
  await expect(dialog).toContainText(
    "The misregistration is left out: the press adds its own.",
  );
  await dialog
    .getByRole("button", { name: "SVG", exact: true })
    .first()
    .click();
  await expect(dialog).toContainText(
    "The inks are in register: the misregistration is left out.",
  );
  await page.keyboard.press("Escape");

  await page
    .getByRole("button", { name: "Reset misregistration to default" })
    .click();
  await expect.poll(() => canvasPrint(page)).toBe(registered);
});

test("a seamless tile comes to whole patterns and repeats across the canvas", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/editor?algorithm=bayer-8-8");
  await page.waitForLoadState("networkidle");
  await page
    .getByLabel(/drop an image/i)
    .setInputFiles("tests/fixtures/sphere-250.png");
  await expect(live(page)).toContainText("Rendered image is ready");
  const canvas = page.getByRole("application");
  const width = page.getByRole("spinbutton", { name: "Output size" });
  await expect(width).toHaveValue("250");
  // One image on the mat.
  await expect(canvas).toHaveAccessibleName("Processed image canvas");
  expect(await cornerAlpha(page)).toBe(0);

  await pressFold(page, "Tile and print size");
  const tile = page.getByRole("group", { name: "Seamless tile" });
  await expect(tile.getByRole("button", { name: "Off" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await tile.getByRole("button", { name: "Repeat" }).click();
  // 250 px isn't a whole number of 8 px matrices; 248 is.
  await expect(width).toHaveValue("248");
  await expect(
    page.getByText("248 × 248 px: whole 8 × 8 px patterns"),
  ).toBeVisible();
  await expect(canvas).toHaveAccessibleName(
    "Processed image canvas, repeated as a tile",
  );
  await expect.poll(() => cornerAlpha(page)).toBe(255);
  await expectNoAccessibilityViolations(page);

  // A typed width lands on whole patterns too, and the export follows.
  await width.fill("100");
  await width.press("Enter");
  await expect(width).toHaveValue("104");
  await expect(live(page)).toContainText("Rendered image is ready");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await expect(
    dialog.getByRole("button", { name: /^1x, 104 by 104 pixels/ }),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  // Compared with the original, it is one image again.
  await page.getByRole("button", { name: "Split", exact: true }).click();
  await expect.poll(() => cornerAlpha(page)).toBe(0);
  await page.getByRole("button", { name: "Result", exact: true }).click();
  await expect.poll(() => cornerAlpha(page)).toBe(255);

  // Mirrored, any image repeats; error diffusion fits any size.
  await tile.getByRole("button", { name: "Mirror" }).click();
  await expect(tile.getByRole("button", { name: "Mirror" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("combobox", { name: "Algorithm" }).click();
  await page.getByRole("option", { name: "Floyd–Steinberg" }).click();
  await expect(width).toHaveValue("100");
  await expect(page.getByText(/whole 8 × 8 px patterns/)).toHaveCount(0);

  await tile.getByRole("button", { name: "Off" }).click();
  await expect(canvas).toHaveAccessibleName("Processed image canvas");
  await expect.poll(() => cornerAlpha(page)).toBe(0);
});

test("RGB dithers three lights, and saves one plate and one SVG layer each", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSample(page, "&algorithm=halftone");
  const mono = await canvasPrint(page);
  await page.getByRole("button", { name: "RGB", exact: true }).click();
  // Green takes the screen's angle, red and blue 30° to either side.
  await expect(
    page.getByRole("list", { name: "Lights" }).getByRole("listitem"),
  ).toHaveText(["Redscreen at 15°", "Greenscreen at 45°", "Bluescreen at 75°"]);
  await expect
    .poll(() => canvasPrint(page), { message: "RGB renders" })
    .not.toBe(mono);
  // Three lights, each on or off, where 1-bit has two colors.
  expect((await canvasColors(page)).length).toBeGreaterThan(2);
  // Several lights can be out of register, like inks.
  await expect(
    page.getByRole("slider", { name: "Misregistration" }),
  ).toHaveAttribute("aria-valuetext", "0 px");
  await expectNoAccessibilityViolations(page);

  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: "Plates", exact: true }).click();
  await expect(
    dialog.getByRole("list", { name: "Plates" }).getByRole("listitem"),
  ).toHaveText(["Red", "Green", "Blue"]);
  await expect(dialog).toContainText("per light");
  await dialog.getByRole("button", { name: /^1x,/ }).click();
  const zip = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save plates" }).click();
  const plates = await zip;
  expect(plates.suggestedFilename()).toBe(
    "synthwave-sunset-halftone-rgb-plates.zip",
  );
  expect(zipNames(readFileSync(await plates.path()))).toEqual([
    "synthwave-sunset-halftone-rgb-composite.png",
    "synthwave-sunset-halftone-rgb-1-red-ff0000.png",
    "synthwave-sunset-halftone-rgb-2-green-00ff00.png",
    "synthwave-sunset-halftone-rgb-3-blue-0000ff.png",
  ]);

  // As vectors: a layer per light, added up on black as a screen does.
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await dialog.getByRole("button", { name: "SVG", exact: true }).click();
  await expect(dialog).toContainText("per light");
  const saved = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save SVG" }).click();
  const file = await saved;
  expect(file.suggestedFilename()).toBe("synthwave-sunset-halftone-rgb.svg");
  const svg = await readSvg(page, readFileSync(await file.path(), "utf8"));
  expect(svg.error).toBeNull();
  expect(svg.layers).toEqual([
    { id: "paper-000000", fill: "#000000", blend: "", shapes: 1 },
    { id: "ink-1-red-ff0000", fill: "#ff0000", blend: "screen", shapes: 1 },
    { id: "ink-2-green-00ff00", fill: "#00ff00", blend: "screen", shapes: 1 },
    { id: "ink-3-blue-0000ff", fill: "#0000ff", blend: "screen", shapes: 1 },
  ]);
});

test("a knocked out color is left out of the image and of its PNG", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSample(page, "&palette=pico8");
  const whole = await canvasPrint(page);
  const knockout = page.getByRole("checkbox", { name: "Knock out a color" });
  const tolerance = page.getByRole("slider", { name: "Tolerance" });
  const feather = page.getByRole("slider", { name: "Feather" });
  // Nothing to set until it is on.
  await pressFold(page, "More options for color");
  await expect(knockout).not.toBeChecked();
  await expect(tolerance).toHaveCount(0);

  await knockout.click();
  await expect(page.getByLabel("Color to knock out")).toHaveValue("#000000");
  await expect(tolerance).toHaveAttribute("aria-valuetext", "10%");
  await expect(feather).toHaveAttribute("aria-valuetext", "10%");
  await expect
    .poll(() => canvasPrint(page), { message: "black is cut out" })
    .not.toBe(whole);
  await expectNoAccessibilityViolations(page);

  // A wider tolerance takes more, a longer feather thins out more.
  for (const slider of [tolerance, feather]) {
    const before = await canvasPrint(page);
    await slider.focus();
    await page.keyboard.press("PageUp");
    await expect(slider).toHaveAttribute("aria-valuetext", "20%");
    await expect.poll(() => canvasPrint(page)).not.toBe(before);
  }
  // Another color, another cut.
  const cut = await canvasPrint(page);
  await page.getByLabel("Color to knock out").fill("#ffec27");
  await expect.poll(() => canvasPrint(page)).not.toBe(cut);

  // The PNG is transparent where the color was.
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("button", { name: /^1x,/ }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save PNG" }).click();
  const png = readFileSync(await (await download).path());
  expect(pngChunks(png).has("tRNS")).toBe(true);
  await page.keyboard.press("Escape");

  // Off again, the image is whole, and what was set is kept for next time.
  await knockout.click();
  await expect(tolerance).toHaveCount(0);
  await expect.poll(() => canvasPrint(page)).toBe(whole);
  await knockout.click();
  await expect(tolerance).toHaveAttribute("aria-valuetext", "20%");
  await expect(page.getByLabel("Color to knock out")).toHaveValue("#ffec27");
});
