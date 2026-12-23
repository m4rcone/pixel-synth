import { expect, test, type Page } from "@playwright/test";
import { decodeSettings, SHARE_PARAM } from "../src/lib/editor/share";
import { getPalettePreset } from "../src/lib/palettes";
import { pictureUrl } from "../src/lib/picture-url";
import { siteConfig } from "../src/lib/site-config";
import { canvasColors, dropFile, imageFile, pressFold } from "./helpers";

const live = (page: Page) => page.locator('[aria-live="polite"]');
const stage = (page: Page) =>
  page.getByRole("region", { name: /^Turn any image into/ });
const picture = (page: Page) => stage(page).getByRole("img");

/** Presses a word of the headline. */
const pick = (page: Page, word: string) =>
  stage(page)
    .locator("label")
    .filter({ hasText: new RegExp(`^${word}$`) })
    .click();

/** The settings the stage's link to the editor carries. */
async function linkedSettings(page: Page) {
  const href = await stage(page)
    .getByRole("link", { name: "Open this look in the editor" })
    .getAttribute("href");
  const { searchParams } = new URL(href!, "https://site.test");
  expect(searchParams.get("work")).toBe("night-swim");
  return decodeSettings(searchParams.get(SHARE_PARAM)!)!.settings;
}

/** A gray ramp, dark to light from left to right. */
const ramp = (width: number, height: number) =>
  imageFile("ramp.png", width, height, (x) => {
    const tone = Math.round((x * 255) / (width - 1));
    return [tone, tone, tone];
  });

test("the headline's words change the picture", async ({ page }) => {
  await page.goto("/");
  await expect(picture(page)).toHaveAccessibleName(/Riso blue, pink and black/);
  await expect(picture(page)).toHaveAttribute(
    "src",
    pictureUrl("/stage/ink.png"),
  );

  await pick(page, "Dots");
  await expect(picture(page)).toHaveAccessibleName(/A halftone screen/);
  await expect(picture(page)).toHaveAttribute(
    "src",
    pictureUrl("/stage/dots.png"),
  );
  await expect(
    stage(page).getByRole("slider", { name: "Screen size" }),
  ).toHaveAttribute("aria-valuetext", "8 px");
  expect((await linkedSettings(page)).algorithm).toBe("halftone");

  // The words are one choice to the keyboard, as they are to the eye.
  await stage(page).getByRole("radio", { name: "Dots" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(stage(page).getByRole("radio", { name: "Lines" })).toBeChecked();
  await expect(picture(page)).toHaveAttribute(
    "src",
    pictureUrl("/stage/lines.png"),
  );
});

test("a look stays until the next one's picture is here", async ({ page }) => {
  let arrive = () => {};
  const arrived = new Promise<void>((resolve) => (arrive = resolve));
  await page.route("**/stage/lines.png*", async (route) => {
    await arrived;
    await route.continue();
  });
  await page.goto("/");
  await expect(picture(page)).toHaveAttribute(
    "src",
    pictureUrl("/stage/ink.png"),
  );
  // Longer than a look takes to dissolve in.
  await pick(page, "Lines");
  await page.waitForTimeout(600);
  await expect(stage(page).getByRole("radio", { name: "Lines" })).toBeChecked();
  await expect(picture(page)).toHaveAttribute(
    "src",
    pictureUrl("/stage/ink.png"),
  );
  arrive();
  await expect(picture(page)).toHaveAttribute(
    "src",
    pictureUrl("/stage/lines.png"),
  );
});

test("a slider draws the picture again, and the link carries it", async ({
  page,
}) => {
  await page.goto("/");
  const contrast = stage(page).getByRole("slider", { name: "Contrast" });
  await contrast.focus();
  await page.keyboard.press("End");
  await expect(contrast).toHaveAttribute("aria-valuetext", "1.00");

  // The editor's engine drew it, in the look's own inks.
  const drawn = stage(page).locator("canvas");
  await expect(drawn).toBeVisible();
  const colors = await drawn.evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas
      .getContext("2d")!
      .getImageData(0, 0, canvas.width, canvas.height);
    const seen = new Set<string>();
    for (let i = 0; i < data.length; i += 4) {
      seen.add(`#${[...data.slice(i, i + 3)].map(hex).join("")}`);
    }
    return [...seen];
    function hex(value: number) {
      return value.toString(16).padStart(2, "0");
    }
  });
  expect(getPalettePreset("riso")!.colors.map((c) => c.toLowerCase())).toEqual(
    expect.arrayContaining(colors),
  );
  await expect
    .poll(async () => (await linkedSettings(page)).filters.contrast)
    .toBe(1);

  // Its reset brings the first picture back and hands on the focus.
  await stage(page).getByRole("button", { name: "Reset contrast" }).click();
  await expect(contrast).toBeFocused();
  await expect(picture(page)).toHaveAttribute(
    "src",
    pictureUrl("/stage/ink.png"),
  );

  await contrast.press("End");
  await expect(drawn).toBeVisible();
  await stage(page)
    .getByRole("link", { name: "Open this look in the editor" })
    .click();
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(page.getByRole("button", { name: /^Image menu/ })).toContainText(
    "night-swim.jpg",
  );
  await expect(page.getByRole("slider", { name: "Contrast" })).toHaveAttribute(
    "aria-valuetext",
    "1.00",
  );
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "Riso pink & blue",
  );
});

test("a control tries again after its engine was lost on the way", async ({
  page,
}) => {
  await page.goto("/");
  const contrast = stage(page).getByRole("slider", { name: "Contrast" });
  const lost = stage(page).getByText("That couldn’t be drawn on this page.");
  const scripts = /\/_next\/static\/chunks\//;

  await page.route(scripts, (route) => route.abort());
  await contrast.press("End");
  await expect(lost).toBeVisible();
  // What it showed stays, with the way into the editor.
  await expect(picture(page)).toHaveAttribute(
    "src",
    pictureUrl("/stage/ink.png"),
  );

  await page.unroute(scripts);
  await contrast.press("ArrowLeft");
  await expect(stage(page).locator("canvas")).toBeVisible();
  await expect(lost).toBeHidden();
});

test("the visitor's words and image go to the editor together", async ({
  page,
}) => {
  await page.goto("/");
  await pick(page, "Letters");
  await stage(page).getByRole("textbox", { name: "Your text" }).fill("whale");
  await expect(stage(page).locator("canvas")).toBeVisible();
  await expect
    .poll(async () => (await linkedSettings(page)).ascii.text)
    .toBe("whale ");

  await stage(page)
    .getByLabel("Choose an image")
    .setInputFiles(await ramp(480, 320));
  await expect(page).toHaveURL(/\/editor\?s=[\w-]+$/);
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(page.getByRole("button", { name: /^Image menu/ })).toContainText(
    "ramp.png",
  );
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "ASCII",
  );
  await expect(page.getByRole("textbox", { name: "Your text" })).toHaveValue(
    "whale ",
  );
});

test("an image of the visitor's own opens in the look on the stage", async ({
  page,
}) => {
  await page.goto("/");
  await pick(page, "Pixels");
  await stage(page).locator("label").filter({ hasText: "Game Boy" }).click();
  await expect(stage(page).locator("canvas")).toBeVisible();
  await expect
    .poll(async () => (await linkedSettings(page)).color.palette)
    .toBe("gameboy");

  await stage(page)
    .getByLabel("Choose an image")
    .setInputFiles(await ramp(480, 320));
  await expect(live(page)).toContainText("Rendered image is ready");
  // A quarter of the image, in the four greens and nothing else.
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("120");
  await expect
    .poll(async () => (await canvasColors(page)).sort())
    .toEqual(
      getPalettePreset("gameboy")!
        .colors.map((color) => color.toLowerCase())
        .sort(),
    );
});

test("an image dropped anywhere on the page opens in it too", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await pick(page, "Dots");
  await dropFile(
    page,
    "tests/fixtures/sphere-250.png",
    page.getByRole("heading", { name: "Questions" }),
  );
  await expect(page).toHaveURL(/\/editor\?s=[\w-]+$/);
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Halftone",
  );
  await expect
    .poll(async () => (await canvasColors(page)).slice(0, 2).sort())
    .toEqual(["#0b1026", "#ff5a1f"]);
});

test("the algorithm pointed at is the one the portrait shows", async ({
  page,
}) => {
  await page.goto("/");
  const region = page.getByRole("region", { name: "25 algorithms, one face" });
  const portrait = region.getByRole("figure");
  await expect(portrait.getByRole("img")).toHaveAccessibleName(
    /through Floyd–Steinberg/,
  );
  await region.getByRole("link", { name: "Atkinson 1984" }).hover();
  await expect(portrait.getByRole("img")).toHaveAttribute(
    "src",
    pictureUrl("/bust/atkinson.png"),
  );
  await region.getByRole("link", { name: "Halftone 1880s" }).focus();
  await expect(portrait.getByRole("img")).toHaveAttribute(
    "src",
    pictureUrl("/bust/halftone.png"),
  );
  await portrait.getByRole("link", { name: "Open in the editor" }).click();
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Halftone",
  );
});

test("the print opens in the editor the way it is shown", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: "Open this print in the editor" })
    .click();
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(page.getByRole("button", { name: /^Image menu/ })).toContainText(
    "hot-air-balloon.jpg",
  );
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Halftone",
  );
  await expect(page.getByRole("list", { name: "Inks" })).toBeVisible();
});

test("the photograph of the editor opens what it shows", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: /^The editor with Kickflip open/ })
    .click();
  await expect(live(page)).toContainText("Rendered image is ready");
  await expect(page.getByRole("button", { name: /^Image menu/ })).toContainText(
    "kickflip.jpg",
  );
  // The panel has the sections and the folds the page describes.
  const panel = page.getByRole("region", { name: "Control panel" });
  for (const name of ["Looks", "Dither", "Adjust", "Color", "Size"]) {
    await expect(
      panel.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  }
  await pressFold(page, "More filters");
  for (const name of ["Black point", "White point", "Saturation", "Blur"]) {
    await expect(panel.getByRole("slider", { name })).toBeVisible();
  }
});

test("a palette leads to its page, and the focus to its title", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("region", { name: /^Sixteen palettes/ })
    .getByRole("link", { name: "PICO-8" })
    .click();
  await expect(page).toHaveURL(/\/palettes\/pico-8$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "PICO-8 palette" }),
  ).toBeFocused();
});

test("the questions open from the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Are my images uploaded?").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/turn off your connection/)).toBeVisible();
});

test("the footer links to the source, and to the pages it names", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const footer = page.getByRole("contentinfo");
  const source = footer.getByRole("link", { name: /Source on GitHub/ });
  await expect(source).toHaveAttribute("href", siteConfig.links.repository);
  await expect(source).toHaveAttribute("target", "_blank");
  // A palette without a page lands on its place in /palettes.
  await expect(
    footer.getByRole("link", { name: "Grayscale 4", exact: true }),
  ).toHaveAttribute("href", "/palettes#palette-grayscale-4");

  await footer.getByRole("link", { name: "Privacy", exact: true }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Your images stay on your device",
    }),
  ).toBeFocused();
});
