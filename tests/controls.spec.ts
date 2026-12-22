import { expect, test, type Page } from "@playwright/test";

/** How the inspector's controls answer to the mouse. */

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
