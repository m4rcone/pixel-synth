import { expect, test, type Page } from "@playwright/test";
import { MAX_PALETTE_COLORS, MIN_PALETTE_COLORS } from "../src/lib/palettes";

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
  await page.getByText("More filters").click();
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
    expect(controls, mode).toBeGreaterThan(20);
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

test("a typed size is submitted with Enter, and typed again", async ({
  page,
}) => {
  await openSample(page);
  const size = page.getByLabel("Output size");
  await size.fill("900");
  await size.press("Enter");
  await expect(page.locator("#output-height")).toHaveText("× 600 px");
  await expect(size).toBeFocused();
  // What can't be asked for comes back to what is.
  await size.fill("");
  await size.press("Enter");
  await expect(size).toHaveValue("900");
  await size.fill("99999");
  await size.press("Enter");
  await expect(size).toHaveValue("1800");
  await expect(size).toBeFocused();
  // It follows the size when that changes elsewhere.
  await undo(page).click();
  await expect(size).toHaveValue("900");

  await page.getByRole("checkbox", { name: "Print size" }).click();
  const width = page.getByRole("spinbutton", { name: "Width" });
  await width.fill("6");
  await width.press("Enter");
  await expect(page.locator("#print-readout")).toContainText("6 × 4 in");
  await expect(width).toBeFocused();
  await page.getByRole("button", { name: "cm", exact: true }).click();
  await expect(width).toHaveValue("15.2");
});
