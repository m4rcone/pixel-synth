import { expect, test, type Page } from "@playwright/test";

/** What the buttons, keys and gestures do to the image on the canvas. */

const canvas = (page: Page) => page.getByRole("application").locator("canvas");
const live = (page: Page) => page.locator('[aria-live="polite"]');
const readout = (page: Page) => page.getByRole("button", { name: /^Zoom: / });

/** Opens a 250 × 250 image, shown 1:1 in the middle of the view. */
async function openAtOneToOne(page: Page) {
  await page.goto("/editor");
  await page
    .locator("#image-upload")
    .setInputFiles("tests/fixtures/sphere-250.png");
  await expect(live(page)).toContainText("Rendered image is ready");
  await page.getByRole("button", { name: "1:1", exact: true }).click();
  await expect(readout(page)).toHaveText("Zoom: 1:1");
}

/** Where the image is on the canvas: all that is drawn on it. */
function imageBox(page: Page) {
  return canvas(page).evaluate((element: HTMLCanvasElement) => {
    const { width, height } = element;
    const { data } = element
      .getContext("2d")!
      .getImageData(0, 0, width, height);
    let [left, top, right, bottom] = [width, height, 0, 0];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] === 0) continue;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x + 1);
        bottom = Math.max(bottom, y + 1);
      }
    }
    return { x: left, y: top, width: right - left, height: bottom - top };
  });
}

type Box = Awaited<ReturnType<typeof imageBox>>;

/** Waits for the image to be there, give or take the rounding to a pixel. */
async function expectBox(page: Page, expected: Partial<Box>) {
  await expect(async () => {
    const box = await imageBox(page);
    for (const [side, value] of Object.entries(expected)) {
      const off = Math.abs(box[side as keyof Box] - value);
      expect(off, `${side} of ${JSON.stringify(box)}`).toBeLessThanOrEqual(1);
    }
  }).toPass({ timeout: 4000 });
}

/** A point of the view as the page's coordinates. */
async function onPage(page: Page, x: number, y: number) {
  const view = (await canvas(page).boundingBox())!;
  return { x: view.x + x, y: view.y + y };
}

test("the zoom buttons enlarge and reduce the image from its middle", async ({
  page,
}) => {
  await openAtOneToOne(page);
  const start = await imageBox(page);
  expect(start).toMatchObject({ width: 250, height: 250 });

  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(readout(page)).toHaveText("Zoom: 125%");
  const grown = 250 * 1.25;
  await expectBox(page, {
    x: start.x - (grown - 250) / 2,
    y: start.y - (grown - 250) / 2,
    width: grown,
    height: grown,
  });
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect(readout(page)).toHaveText("Zoom: 1:1");
  await expectBox(page, start);
});

test("the wheel zooms by the distance scrolled, around the pointer", async ({
  page,
}) => {
  await openAtOneToOne(page);
  const start = await imageBox(page);
  // A fifth of the way into the image, and it stays so.
  const pointer = await onPage(page, start.x + 50, start.y + 50);
  await page.mouse.move(pointer.x, pointer.y);
  const larger = { x: start.x + 50 - 55, y: start.y + 50 - 55, width: 275 };

  await page.mouse.wheel(0, -100);
  await expect(readout(page)).toHaveText("Zoom: 110%");
  await expectBox(page, larger);
  await page.mouse.wheel(0, 100);
  await expect(readout(page)).toHaveText("Zoom: 1:1");
  await expectBox(page, start);

  // Sideways nothing moves: the scroll after it starts from the same place.
  for (let i = 0; i < 5; i++) await page.mouse.wheel(40, 0);
  // A trackpad's small steps add up to the same distance.
  for (let i = 0; i < 10; i++) await page.mouse.wheel(0, -10);
  await expect(readout(page)).toHaveText("Zoom: 110%");
  await expectBox(page, larger);
});

test("a pinch zooms as far as the fingers spread, and moves with them", async ({
  page,
}) => {
  await openAtOneToOne(page);
  const start = await imageBox(page);
  const middle = await onPage(page, start.x + 125, start.y + 125);
  const session = await page.context().newCDPSession(page);

  // Two fingers on the screen: twice as far apart, their middle 30 px to the
  // right and 20 px down.
  const touch = (type: string, progress?: number) =>
    session.send("Input.dispatchTouchEvent", {
      type: type as "touchStart",
      touchPoints:
        progress === undefined
          ? []
          : [-1, 1].map((side, id) => ({
              id,
              x: middle.x + side * (40 + 40 * progress) + 30 * progress,
              y: middle.y + 20 * progress,
            })),
    });
  await touch("touchStart", 0);
  for (let step = 1; step <= 8; step++) await touch("touchMove", step / 8);
  await touch("touchEnd");
  await expect(readout(page)).toHaveText("Zoom: 2×");
  await expectBox(page, {
    x: start.x - 125 + 30,
    y: start.y - 125 + 20,
    width: 500,
    height: 500,
  });

  // On a trackpad, which the browser reports as a wheel with Ctrl held.
  await page.getByRole("button", { name: "Fit", exact: true }).click();
  await page.getByRole("button", { name: "1:1", exact: true }).click();
  await expect(readout(page)).toHaveText("Zoom: 1:1");
  await session.send("Input.synthesizePinchGesture", {
    ...middle,
    scaleFactor: 2,
    gestureSourceType: "mouse",
  });
  // On a busy machine the steps Chrome sends add up to a hair under or over
  // 2, which reads "200%".
  await expect(readout(page)).toHaveText(/^Zoom: (2×|200%)$/);
  await expectBox(page, { x: start.x - 125, y: start.y - 125, width: 500 });
});

for (const density of [1, 2]) {
  test.describe(`on a screen of ${density}×`, () => {
    test.use({ deviceScaleFactor: density });

    test("Fit enlarges in whole steps, every dot the same size", async ({
      page,
    }) => {
      /** Whether each dot of the image is a block of so many pixels. */
      const evenDots = async (side: number) => {
        const box = await imageBox(page);
        return canvas(page).evaluate(
          (element: HTMLCanvasElement, { box, side }) => {
            const { x, y, width, height } = box;
            const { buffer } = element
              .getContext("2d")!
              .getImageData(x, y, width, height).data;
            const pixels = new Uint32Array(buffer);
            return pixels.every((pixel, i) => {
              const [column, row] = [i % width, Math.floor(i / width)];
              const corner =
                (row - (row % side)) * width + column - (column % side);
              return pixel === pixels[corner];
            });
          },
          { box, side },
        );
      };
      await page.goto("/editor?sample=1");
      await expect(live(page)).toContainText("Rendered image is ready");
      // The sample opens at 840 × 560: a dot to a pixel of a common screen,
      // to four of one twice as sharp.
      await expect(readout(page)).toHaveText(
        density === 1 ? "Zoom: Fit 1:1" : "Zoom: Fit 2×",
      );
      await expectBox(page, { width: 840 * density, height: 560 * density });
      expect(await evenDots(density)).toBe(true);

      // Fewer pixels, larger ones: as many times as fit, never a part more.
      const size = page.getByRole("spinbutton", { name: "Output size" });
      await size.fill("330");
      await size.press("Enter");
      const steps = density === 1 ? 2 : 5;
      await expect(readout(page)).toHaveText(`Zoom: Fit ${steps}×`);
      await expectBox(page, { width: 330 * steps, height: 220 * steps });
      expect(await evenDots(steps)).toBe(true);
    });
  });
}

for (const [screen, width, height, density] of [
  ["a phone", 393, 659, 3],
  ["a phone on its side", 852, 340, 3],
  ["a tablet", 820, 1106, 2],
  ["a tablet on its side", 1133, 670, 2],
  ["a small laptop", 1366, 641, 1],
] as const) {
  test.describe(`on ${screen}`, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: density });

    test("an image opens filling the canvas, all of it in sight", async ({
      page,
    }) => {
      await page.goto("/editor?sample=1");
      await expect(live(page)).toContainText("Rendered image is ready");
      await expect(readout(page)).toHaveText(/^Zoom: Fit (1:1|2×)$/);
      const view = await canvas(page).evaluate((element: HTMLCanvasElement) => [
        element.width,
        element.height,
      ]);
      // The panel may still be on its way in, from lg.
      await expect(async () => {
        const image = await imageBox(page);
        const share = Math.max(image.width / view[0], image.height / view[1]);
        expect(share).toBeGreaterThan(0.94);
        expect(share).toBeLessThan(0.98);
      }).toPass({ timeout: 4000 });
      await expect(canvas(page)).toBeInViewport({ ratio: 1 });
      await expect(readout(page)).toBeInViewport({ ratio: 1 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    });
  });
}

test("the zoom is said once: beside Fit, or with it on a phone", async ({
  page,
}) => {
  await page.goto("/editor?sample=1");
  await expect(live(page)).toContainText("Rendered image is ready");
  const fit = page.getByRole("button", { name: "Fit", exact: true });
  const said = () => readout(page).innerText();
  await expect(fit).toHaveAttribute("aria-pressed", "true");
  expect(await said()).toMatch(/1:1$/);
  expect(await said()).not.toContain("Fit");

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(fit).toBeHidden();
  expect(await said()).toContain("Fit");
});

test("dragging moves the image with the pointer", async ({ page }) => {
  await openAtOneToOne(page);
  const start = await imageBox(page);
  const from = await onPage(page, start.x + 100, start.y + 100);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 70, from.y - 45, { steps: 7 });
  await page.mouse.up();
  await expectBox(page, { ...start, x: start.x + 70, y: start.y - 45 });

  // Released, the pointer moves alone.
  await page.mouse.move(from.x, from.y);
  await expectBox(page, { ...start, x: start.x + 70, y: start.y - 45 });
});

test("the arrows move the image, and never out of the view", async ({
  page,
}) => {
  await openAtOneToOne(page);
  const start = await imageBox(page);
  const view = (await canvas(page).boundingBox())!;
  await page.getByRole("application").focus();

  await page.keyboard.press("ArrowRight");
  await expect(live(page)).toHaveText("Canvas panned right.");
  await expect
    .poll(async () => (await imageBox(page)).x)
    .toBeGreaterThan(start.x);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowUp");
  await expect(live(page)).toHaveText("Canvas panned up.");
  await expect.poll(async () => (await imageBox(page)).y).toBeLessThan(start.y);
  await expectBox(page, { x: start.x });

  for (let i = 0; i < 30; i++) await page.keyboard.press("Shift+ArrowRight");
  await expect(live(page)).toHaveText("The image is at the edge of the view.");
  await expectBox(page, { x: view.width - 48 });
  // The first press back moves it: nothing to undo from the presses that
  // did nothing.
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(live(page)).toHaveText("Canvas panned left.");
  await expectBox(page, { x: view.width - 48 - 100 });
});

test("the split view's divider follows the pointer, the original on its left", async ({
  page,
}) => {
  await openAtOneToOne(page);
  const compare = page.getByRole("group", { name: "Compare" });
  const view = (await canvas(page).boundingBox())!;
  // A row of the image away from the divider's grip.
  const row = (y = Math.round(view.height / 2) + 40) =>
    canvas(page).evaluate((element: HTMLCanvasElement, y) => {
      const { data } = element
        .getContext("2d")!
        .getImageData(0, y, element.width, 1);
      return Array.from(new Uint32Array(data.buffer));
    }, y);
  const result = await row();
  await compare.getByRole("button", { name: "Original" }).click();
  await expect.poll(row).not.toEqual(result);
  const original = await row();

  await compare.getByRole("button", { name: "Split" }).click();
  const middle = await onPage(page, view.width / 2, 40);
  await page.mouse.move(middle.x, middle.y);
  await page.mouse.down();
  await page.mouse.move(middle.x - 60, middle.y, { steps: 6 });
  await page.mouse.up();

  const divider = Math.round(view.width / 2 - 60);
  await expect(async () => {
    const shown = await row();
    const [left, right] = [divider - 2, divider + 2];
    expect(shown.slice(0, left)).toEqual(original.slice(0, left));
    expect(shown.slice(right)).toEqual(result.slice(right));
  }).toPass({ timeout: 4000 });
});
