import { expect, test, type Page } from "@playwright/test";
import {
  getPalettePreset,
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
} from "../src/lib/palettes";
import {
  canvasColors,
  canvasPrint,
  gifFile,
  imageFile,
  pressFold,
  WHOLE_IMAGE,
} from "./helpers";

/** How the inspector's controls answer to the mouse and the keyboard. */

const live = (page: Page) => page.locator('[aria-live="polite"]');
const slider = (page: Page, name: string) =>
  page.getByRole("slider", { name, exact: true });
const undo = (page: Page) =>
  page.getByRole("button", { name: "Undo", exact: true });

async function openSample(page: Page, query = "") {
  await page.goto(`/editor?sample=1${query}`);
  await expect(live(page)).toContainText("Rendered image is ready");
}

/** Opens every fold of the panel. */
const openFolds = (page: Page) =>
  page
    .getByRole("region", { name: "Control panel" })
    .evaluate((panel) =>
      panel.querySelectorAll("details").forEach((fold) => (fold.open = true)),
    );

/** The line of a slider, as the page's coordinates. */
async function lineOf(page: Page, id: string) {
  const line = page.locator(`#${id}`);
  await line.scrollIntoViewIfNeeded();
  return (await line.boundingBox())!;
}

test("a slider takes the clicks near its line", async ({ page }) => {
  await openSample(page);
  const diffusion = slider(page, "Error diffusion");
  const line = await lineOf(page, "dither-diffusion");
  const middle = line.y + line.height / 2;
  for (const [share, away] of [
    [0.5, 0],
    [0.25, -10],
    [0.75, 10],
  ]) {
    await page.mouse.click(line.x + line.width * share, middle + away);
    await expect(diffusion).toHaveAttribute(
      "aria-valuenow",
      new RegExp(`^${share}\\d*$`),
    );
  }
  // Farther than that is another control's.
  await page.mouse.click(line.x + line.width * 0.5, middle + 16);
  await expect(diffusion).toHaveAttribute("aria-valuenow", /^0\.75/);
});

test("a slider's target covers no other control", async ({ page }) => {
  await openSample(page);
  const panel = page.getByRole("region", { name: "Control panel" });
  await openFolds(page);
  /** The controls a slider answers for, at the middle or inside an edge. */
  const covered = () =>
    panel.evaluate((element) => {
      const controls = [
        ...element.querySelectorAll<HTMLElement>(
          "button, input, a[href], [role=combobox]",
        ),
      ].filter((control) => control.getBoundingClientRect().height > 0);
      return {
        controls: controls.length,
        wrong: controls
          .filter((control) => {
            control.scrollIntoView({ block: "center" });
            const box = control.getBoundingClientRect();
            const x = box.left + box.width / 2;
            return [box.top + 1, box.top + box.height / 2, box.bottom - 1].some(
              (y) =>
                document
                  .elementFromPoint(x, y)
                  ?.closest('[data-slot="slider"]'),
            );
          })
          .map((control) => control.getAttribute("aria-label") ?? control.id),
      };
    });
  const modes = page.getByRole("group", { name: "Color mode" });
  for (const mode of ["1-bit", "Palette", "CMYK", "RGB"]) {
    await modes.getByRole("button", { name: mode, exact: true }).click();
    const { controls, wrong } = await covered();
    expect(controls, mode).toBeGreaterThan(35);
    expect(wrong, mode).toEqual([]);
  }
});

test("a double-click on a slider resets it in one step", async ({ page }) => {
  await openSample(page);
  const diffusion = slider(page, "Error diffusion");
  const line = await lineOf(page, "dither-diffusion");
  const at = (share: number) =>
    [line.x + line.width * share, line.y + line.height / 2] as const;

  // From the default, back to it: nothing to undo.
  await page.mouse.dblclick(...at(0.5));
  await expect(diffusion).toHaveAttribute("aria-valuenow", "1");
  await expect(undo(page)).toBeDisabled();

  await page.mouse.click(...at(0.25));
  await expect(diffusion).toHaveAttribute("aria-valuenow", /^0\.25/);
  await expect(undo(page)).toBeEnabled();
  await page.mouse.dblclick(...at(0.75));
  await expect(diffusion).toHaveAttribute("aria-valuenow", "1");
  // One step back is the value before the double-click, not the place where
  // its first click took the knob.
  await undo(page).click();
  await expect(diffusion).toHaveAttribute("aria-valuenow", /^0\.25/);
  await undo(page).click();
  await expect(diffusion).toHaveAttribute("aria-valuenow", "1");
  await expect(undo(page)).toBeDisabled();
});

test("a button that goes with its own change hands the focus on", async ({
  page,
}) => {
  await openSample(page, "&palette=pico8");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });

  const palette = page.getByRole("combobox", { name: "Palette" });
  await button("Extract from image").press("Enter");
  await expect(palette).toHaveText("From image");
  await expect(palette).toBeFocused();
  await expect(live(page)).toContainText("Rendered image is ready");
  await button("Edit colors").press("Enter");
  await expect(palette).toHaveText("Custom");
  await expect(palette).toBeFocused();

  const color = (n: number) => page.getByLabel(`Color ${n}`, { exact: true });
  const importColors = async (count: number) => {
    await button("Import").click();
    const dialog = page.getByRole("dialog", { name: "Import a palette" });
    const colors = Array.from({ length: count }, (_, n) => `#2040${n + 10}`);
    await dialog.getByLabel("Colors").fill(colors.join(" "));
    await dialog.getByRole("button", { name: "Import colors" }).click();
    // The window hands the focus back once it has closed, and not before.
    await expect(dialog).toHaveCount(0);
    await expect(button("Import")).toBeFocused();
    await expect(color(count)).toBeVisible();
    await expect(color(count + 1)).toHaveCount(0);
  };
  await importColors(MAX_PALETTE_COLORS - 1);
  await button("Add color").press("Enter");
  await expect(button("Add color")).toHaveCount(0);
  await expect(color(MAX_PALETTE_COLORS)).toBeFocused();

  await importColors(MIN_PALETTE_COLORS + 2);
  // The next color takes the button over, but there is none after the last.
  await button("Remove color 2").press("Enter");
  await expect(color(MIN_PALETTE_COLORS + 2)).toHaveCount(0);
  await expect(button("Remove color 2")).toBeFocused();
  await importColors(MIN_PALETTE_COLORS + 2);
  await button(`Remove color ${MIN_PALETTE_COLORS + 2}`).press("Enter");
  await expect(color(MIN_PALETTE_COLORS + 1)).toBeFocused();
  // At the fewest colors, no button is left.
  await button("Remove color 1").press("Enter");
  await expect(button("Remove color 1")).toHaveCount(0);
  await expect(color(1)).toBeFocused();
});

test("an image opens at a size of its own, until one is chosen", async ({
  page,
}) => {
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  const files = page.locator('input[type="file"]').first();
  const size = page.getByRole("spinbutton", { name: "Output size" });
  const height = page.locator("#output-height");
  const picture = (name: string, width: number, height: number) =>
    imageFile(name, width, height, (x) => (x % 2 ? [0, 0, 0] : [255, 90, 0]));

  await files.setInputFiles(await picture("photo.png", 1200, 900));
  await expect(size).toHaveValue("747");
  await expect(height).toHaveText("× 560 px");
  // Another shape, another size: this one as wide as the canvas.
  await files.setInputFiles(await picture("panorama.png", 1500, 300));
  await expect(size).toHaveValue("883");
  await expect(height).toHaveText("× 177 px");

  // The whole image, and back to the size it opened at.
  const scale = slider(page, "Scale");
  await scale.focus();
  await page.keyboard.press("End");
  await expect(size).toHaveValue("1500");
  await page.getByRole("button", { name: "Reset output size" }).click();
  await expect(size).toHaveValue("883");
  await expect(scale).toHaveAttribute("aria-valuetext", "59%");
  // Typed in, that size is no choice either: the next image has its own.
  await size.fill("300");
  await size.press("Enter");
  await expect(height).toHaveText("× 60 px");
  await size.fill("883");
  await size.press("Enter");
  await files.setInputFiles(await picture("photo.png", 1200, 900));
  await expect(size).toHaveValue("747");
});

test("an animation opens at a size its playback leaves room for", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/editor");
  await page.waitForLoadState("networkidle");
  const files = page.locator('input[type="file"]').first();
  const zoom = page.getByRole("button", { name: /^Zoom:/ });
  const [width, height] = [800, 600];
  await files.setInputFiles(
    await imageFile("still.png", width, height, () => [90, 90, 90]),
  );
  await expect(page.locator("#output-height")).toHaveText("× 560 px");
  await expect(zoom).toHaveAccessibleName("Zoom: 1:1");
  // As tall as a still, it would be shrunk to fit and its dots would blur.
  await files.setInputFiles(
    gifFile("moving.gif", width, height, 2, (x, _, n) =>
      (x + n) % 2 ? [0, 0, 0] : [255, 90, 0],
    ),
  );
  await expect(live(page)).toContainText("Animation ready.");
  await expect(page.locator("#output-height")).toHaveText("× 518 px");
  await expect(zoom).toHaveAccessibleName("Zoom: 1:1");
});

test("a link from before images opened smaller still opens them whole", async ({
  page,
}) => {
  await openSample(page, `&${WHOLE_IMAGE}`);
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("1800");
});

test("a typed size is submitted with Enter, and typed again", async ({
  page,
}) => {
  await openSample(page);
  const size = page.getByRole("spinbutton", { name: "Output size" });
  await size.fill("450");
  await size.press("Enter");
  await expect(page.locator("#output-height")).toHaveText("× 300 px");
  await expect(size).toBeFocused();
  // What can't be asked for comes back to what is.
  await size.fill("");
  await size.press("Enter");
  await expect(size).toHaveValue("450");
  await size.fill("99999");
  await size.press("Enter");
  await expect(size).toHaveValue("1800");
  await expect(size).toBeFocused();
  // It follows the size when that changes elsewhere.
  await undo(page).click();
  await expect(size).toHaveValue("450");
  // It and the slider under it are one setting: they go together.
  const scale = slider(page, "Scale");
  await expect(scale).toHaveAttribute("aria-valuetext", "25%");
  await scale.focus();
  await page.keyboard.press("Home");
  await expect(scale).toHaveAttribute("aria-valuetext", "5%");
  await expect(size).toHaveValue("90");
  await expect(page.locator("#output-height")).toHaveText("× 60 px");

  await pressFold(page, "Tile and print size");
  await page.getByRole("checkbox", { name: "Print size" }).click();
  const width = page.getByRole("spinbutton", { name: "Width" });
  await width.fill("6");
  await width.press("Enter");
  await expect(page.locator("#print-readout")).toContainText("6 × 4 in");
  await expect(width).toBeFocused();
  await page.getByRole("button", { name: "cm", exact: true }).click();
  await expect(width).toHaveValue("15.2");
});

/** Where a slider's value reads, and is typed. */
const readout = (page: Page, id: string) => page.locator(`output[for="${id}"]`);

test("a slider's value can be typed where it reads", async ({ page }) => {
  await openSample(page);
  const contrast = slider(page, "Contrast");
  const value = readout(page, "filter-contrast");
  const field = page.getByRole("textbox", { name: "Contrast", exact: true });
  const before = await canvasPrint(page);

  // Pressed, it opens with what it shows selected: typing takes its place.
  await value.getByRole("button").click();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("0");
  await page.keyboard.type("0,35");
  await page.keyboard.press("Enter");
  await expect(contrast).toHaveAttribute("aria-valuenow", "0.35");
  await expect(value).toHaveText("0.35");
  // The knob takes the focus, so the arrows go on from there.
  await expect(contrast).toBeFocused();
  await expect
    .poll(() => canvasPrint(page), { message: "a typed contrast renders" })
    .not.toBe(before);
  await page.keyboard.press("ArrowRight");
  await expect(contrast).toHaveAttribute("aria-valuenow", "0.36");

  // Escape keeps the value there was, and so does a text without a number.
  const undoOnce = async (to: string) => {
    await undo(page).click();
    await expect(contrast).toHaveAttribute("aria-valuenow", to);
  };
  await undoOnce("0.35");
  await value.getByRole("button").click();
  await page.keyboard.type("0.9");
  await page.keyboard.press("Escape");
  await expect(field).toHaveCount(0);
  await expect(contrast).toHaveAttribute("aria-valuenow", "0.35");
  await expect(contrast).toBeFocused();
  await value.getByRole("button").click();
  await page.keyboard.type("lots");
  await page.keyboard.press("Enter");
  await expect(contrast).toHaveAttribute("aria-valuenow", "0.35");

  // Leaving the field keeps what is typed; past the end, it is the end.
  await value.getByRole("button").click();
  await page.keyboard.type("12");
  await page.getByRole("heading", { name: "Adjust" }).click();
  await expect(field).toHaveCount(0);
  await expect(contrast).toHaveAttribute("aria-valuenow", "1");

  // Each typed value is one step, and the ones that changed nothing, none.
  await undoOnce("0.35");
  await undoOnce("0");
  await expect(undo(page)).toBeDisabled();
  await expect.poll(() => canvasPrint(page)).toBe(before);
});

test("on a slider's knob, a digit or Enter types its value", async ({
  page,
}) => {
  await openSample(page);
  const type = async (name: string, keys: string, shown: string) => {
    await slider(page, name).focus();
    await page.keyboard.type(keys);
    await expect(
      page.getByRole("textbox", { name, exact: true }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(slider(page, name)).toHaveAttribute("aria-valuetext", shown);
    await expect(slider(page, name)).toBeFocused();
  };
  await type("Contrast", ".4", "0.40");
  await type("Brightness", "-0.2", "-0.20");
  // As it reads: a percentage. And exactly, where the slider's steps skip it.
  await type("Error diffusion", "55", "55%");
  await type("Gamma", "2.2", "2.20");

  // Enter opens what is there, to change a part of it.
  await slider(page, "Gamma").focus();
  await page.keyboard.press("Enter");
  const gamma = page.getByRole("textbox", { name: "Gamma", exact: true });
  await expect(gamma).toHaveValue("2.2");
  await gamma.press("ArrowRight");
  await page.keyboard.type("5");
  await page.keyboard.press("Enter");
  await expect(slider(page, "Gamma")).toHaveAttribute("aria-valuetext", "2.25");
  // Shortcuts are not typing: this one undoes.
  await page.keyboard.press("ControlOrMeta+z");
  await expect(slider(page, "Gamma")).toHaveAttribute("aria-valuetext", "2.20");
  await expect(gamma).toHaveCount(0);
});

test("a value typed back as it reads changes nothing", async ({ page }) => {
  await openSample(page, "&algorithm=line-screen");
  const typed = new Set<string>();
  for (const mode of ["1-bit", "Palette", "CMYK"]) {
    await page
      .getByRole("group", { name: "Color mode" })
      .getByRole("button", { name: mode, exact: true })
      .click();
    if (mode === "1-bit") {
      await page.getByRole("button", { name: "3 colors" }).click();
    }
    await expect(live(page)).toContainText("Rendered image is ready");
    await openFolds(page);
    const settings = () =>
      page
        .getByRole("region", { name: "Control panel" })
        .getByRole("slider")
        .evaluateAll((sliders) =>
          sliders.map((s) => s.getAttribute("aria-valuenow")).join(),
        );
    const before = await settings();
    const values = page
      .getByRole("region", { name: "Control panel" })
      .getByTitle("Type a value");
    const count = await values.count();
    expect(count, mode).toBeGreaterThan(8);
    for (let index = 0; index < count; index++) {
      const value = values.nth(index);
      const id = await value.evaluate(
        (button) => button.closest("output")!.htmlFor.value,
      );
      await value.click();
      await page.keyboard.press("Enter");
      await expect(values, id).toHaveCount(count);
      expect(await settings(), id).toBe(before);
      typed.add(id);
    }
  }
  // Every kind of value was among them.
  for (const id of [
    "dither-threshold",
    "dither-screen-size",
    "dither-screen-angle",
    "dither-screen-displace",
    "filter-gamma",
    "filter-brightness",
    "filter-blackPoint",
    "tone-midtones-range",
    "cmyk-black",
  ]) {
    expect([...typed]).toContain(id);
  }
});

/**
 * Moves the pointer onto an option, and a little more: reaching it can
 * scroll the list under a pointer that then rests.
 */
async function pointAt(page: Page, name: string) {
  const option = page.getByRole("option", { name });
  await option.hover();
  await option.hover({ position: { x: 40, y: 12 } });
  await expect(option).toBeFocused();
}

test("a list shows each option on the image before one is chosen", async ({
  page,
}) => {
  // The panel comes in at once, so the canvas has its size from the start.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSample(page);
  const print = () => canvasPrint(page);
  const before = await print();
  const list = page.getByRole("combobox", { name: "Algorithm" });
  const option = (name: string) => page.getByRole("option", { name });

  // By the arrows; closed with none chosen, everything is as it was.
  await list.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await expect(option("Jarvis–Judice–Ninke")).toBeFocused();
  await expect.poll(print).not.toBe(before);
  const jarvis = await print();
  await page.keyboard.press("ArrowDown");
  await expect.poll(print).not.toBe(jarvis);
  await page.keyboard.press("Escape");
  await expect.poll(print).toBe(before);
  await expect(list).toHaveText("Floyd–Steinberg");
  await expect(undo(page)).toBeDisabled();

  // By the pointer; off the options, the image as it was.
  await list.click();
  await pointAt(page, "Bayer 8×8");
  await expect.poll(print).not.toBe(before);
  await page.mouse.move(200, 300);
  await expect.poll(print).toBe(before);
  await pointAt(page, "Bayer 8×8");
  await expect.poll(print).not.toBe(before);
  const tried = await print();

  // Chosen, it stays: the old look never shows in between.
  await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>(
      "#editor-canvas canvas",
    )!;
    const seen = new Set<number>();
    const look = () => {
      const { data } = canvas
        .getContext("2d")!
        .getImageData(0, 0, canvas.width, canvas.height);
      let hash = 0;
      for (let i = 0; i < data.length; i += 7) hash = (hash * 31 + data[i]) | 0;
      seen.add(hash);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
    Object.assign(window, { seen });
  });
  await option("Bayer 8×8").click();
  await expect(list).toHaveText("Bayer 8×8");
  await expect(live(page)).toContainText("Rendered image is ready");
  await page.waitForTimeout(400);
  expect(
    await page.evaluate(() => [
      ...(window as unknown as { seen: Set<number> }).seen,
    ]),
  ).toEqual([tried]);
  await undo(page).click();
  await expect.poll(print).toBe(before);
  await expect(undo(page)).toBeDisabled();
});

test("the palettes show on the image too, with their own colors", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSample(page, "&palette=gameboy");
  /** Whether every color on the image is one of the palette's. */
  const drawnWith = async (id: "gameboy" | "pico8") => {
    const colors: string[] = getPalettePreset(id)!.colors.map((color) =>
      color.toLowerCase(),
    );
    return (await canvasColors(page)).every((color) => colors.includes(color));
  };
  await expect.poll(() => drawnWith("gameboy")).toBe(true);

  const list = page.getByRole("combobox", { name: "Palette" });
  await list.click();
  await pointAt(page, "PICO-8");
  await expect.poll(() => drawnWith("pico8")).toBe(true);
  await page.keyboard.press("Escape");
  await expect.poll(() => drawnWith("gameboy")).toBe(true);
  await expect(list).toContainText("Game Boy");
  // The palette's own way to match colors was tried with it, and left too.
  await expect(
    page.getByRole("button", { name: "Brightness", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");

  // Matched another way by hand, the palette stays so as its list opens on
  // it: choosing it again would change nothing.
  const byBrightness = await canvasPrint(page);
  await page.getByRole("button", { name: "Color", exact: true }).click();
  await expect.poll(() => canvasPrint(page)).not.toBe(byBrightness);
  const byColor = await canvasPrint(page);
  await list.click();
  const chosen = page.getByRole("option", { name: "Game Boy", exact: true });
  await expect(chosen).toBeFocused();
  await page.waitForTimeout(400);
  expect(await canvasPrint(page)).toBe(byColor);
  await pointAt(page, "PICO-8");
  await expect.poll(() => drawnWith("pico8")).toBe(true);
  await chosen.hover();
  await expect(chosen).toBeFocused();
  await expect.poll(() => canvasPrint(page)).toBe(byColor);
});

for (const [algorithm, name, option] of [
  ["halftone", "Dot shape", "Diamond"],
  ["ascii", "Character set", "Blocks"],
]) {
  test(`the ${name} list shows its options on the image`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openSample(page, `&algorithm=${algorithm}`);
    const before = await canvasPrint(page);
    await page.getByRole("combobox", { name }).click();
    await pointAt(page, option);
    await expect.poll(() => canvasPrint(page)).not.toBe(before);
    await page.keyboard.press("Escape");
    await expect.poll(() => canvasPrint(page)).toBe(before);
  });
}
