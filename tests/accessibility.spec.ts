import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { pressFold } from "./helpers";

const TINY_PNG = Buffer.from(
  // 4×4 RGB gradient
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAANklEQVR4nGNgYGCwsbGpqKjYsmULg4iISEBAQE9Pz4kTJxg0NDRSUlIWLFhw584dhJoPHz4AAOIjFoHzOnRsAAAAAElFTkSuQmCC",
  "base64",
);

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

/**
 * Opens a tiny image and waits for its render: a page still settling (the
 * comparison waiting for a result to compare) isn't the one to analyze.
 */
async function uploadTinyImage(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/drop an image/i).setInputFiles({
    name: "tiny.png",
    mimeType: "image/png",
    buffer: TINY_PNG,
  });
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
}

test.describe("accessibility", () => {
  // Popovers, dialogs and transitions appear at rest, so contrast is measured
  // on their final colors without waiting out an animation.
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  for (const route of [
    "/",
    "/editor",
    "/effects",
    "/effects/halftone",
    "/effects/ascii-art",
    // Two animations in place of the settings.
    "/effects/dithered-gif",
    "/algorithms",
    "/algorithms/floyd-steinberg",
    "/algorithms/blue-noise",
    "/algorithms/random-dither",
    // Each kind of method diagram: variable weights, curve, classes, mixes,
    // characters.
    "/algorithms/ostromoukhov",
    "/algorithms/riemersma",
    "/algorithms/dot-diffusion",
    "/algorithms/knoll",
    "/algorithms/ascii",
    "/palettes/game-boy",
    "/palettes/nes",
    "/palettes/riso",
    "/palettes",
    "/gallery",
    // A still, and an animation with its pause button.
    "/gallery/v8",
    "/gallery/horse-in-motion",
    "/privacy",
    // The same pages with Portuguese's names, in its lengths.
    "/pt-br",
    "/pt-br/editor",
    "/pt-br/efeitos",
    "/pt-br/efeitos/reticula",
    "/pt-br/efeitos/gif-com-dithering",
    "/pt-br/algoritmos",
    "/pt-br/algoritmos/pontos-aglomerados",
    "/pt-br/algoritmos/ostromoukhov",
    "/pt-br/algoritmos/ascii-com-contornos",
    "/pt-br/paletas",
    "/pt-br/paletas/game-boy",
    "/pt-br/galeria",
    "/pt-br/galeria/horse-in-motion",
    "/pt-br/privacidade",
  ]) {
    test(`has no axe violations on ${route}`, async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState("networkidle");

      await expectNoAccessibilityViolations(page);
    });
  }

  // The site footer is the page's contentinfo landmark only outside <main>.
  test("pages keep one header, one main and the footer outside it", async ({
    page,
  }) => {
    for (const route of [
      "/",
      "/effects",
      "/effects/risograph",
      "/algorithms",
      "/algorithms/floyd-steinberg",
      "/palettes",
      "/palettes/game-boy",
      "/gallery",
      "/gallery/v8",
      "/privacy",
      "/no-such-page",
      "/pt-br",
      "/pt-br/efeitos",
      "/pt-br/efeitos/risografia",
      "/pt-br/algoritmos/atkinson",
      "/pt-br/paletas/riso",
      "/pt-br/galeria/v8",
      "/pt-br/privacidade",
      "/pt-br/nao-existe",
    ]) {
      await page.goto(route);
      await expect(page.getByRole("banner"), route).toHaveCount(1);
      await expect(page.getByRole("main"), route).toHaveCount(1);
      await expect(page.getByRole("contentinfo"), route).toHaveCount(1);
    }
  });

  test("the 404 page names the address, leads on and passes axe", async ({
    page,
  }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await page.waitForLoadState("networkidle");

    await expect(
      page.getByRole("heading", { level: 1, name: "This page doesn’t exist" }),
    ).toBeVisible();
    await expect(page.locator("#requested-path")).toHaveText("/no-such-page");
    const main = page.getByRole("main");
    await expect(
      main.getByRole("link", { name: "Go to the home page" }),
    ).toHaveAttribute("href", "/");
    await expect(
      main.getByRole("link", { name: "Open the editor" }),
    ).toHaveAttribute("href", "/editor");
    // Next's built-in 404 paints a white page; this one keeps the paper.
    const background = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor,
    );
    expect(background).toBe("rgb(21, 21, 21)");
    await expectNoAccessibilityViolations(page);
  });

  test("the phone's menu is named, and lists the site", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/effects");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Menu" }).click();
    const menu = page.getByRole("dialog", { name: "Menu" });
    await expect(menu.getByRole("link", { name: "Gallery" })).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });

  test("keyboard focus draws the ink outline", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    // Skip link, logo, then the first header link: no hue in the chrome,
    // focus is drawn in ink.
    for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
    const style = await page.evaluate(() => {
      const css = getComputedStyle(document.activeElement!);
      return { style: css.outlineStyle, color: css.outlineColor };
    });
    expect(style).toEqual({ style: "solid", color: "rgb(242, 242, 242)" });
  });

  test("skip link moves focus to main content", async ({ page }) => {
    await page.goto("/");

    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: "Skip to content" }),
    ).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("the help opens from the keyboard, on the shortcuts", async ({
    page,
  }) => {
    await page.goto("/editor");
    await page.waitForLoadState("networkidle");

    await page.getByRole("button", { name: "Editor help" }).focus();
    await page.keyboard.press("Enter");

    const help = page.getByRole("dialog", { name: "Editor help" });
    const first = help.getByRole("heading").first();
    await expect(first).toHaveText("Shortcuts");
    await expect(first).toBeInViewport();
    await expect(help.getByText("Output size")).toBeAttached();
    await expectNoAccessibilityViolations(page);

    // A phone has no keys to press: it opens on the topics.
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(first).toBeHidden();
    await expect(help.getByText("Output size")).toBeInViewport();
  });

  test("the empty editor's upload button shows keyboard focus", async ({
    page,
  }) => {
    await page.goto("/editor");
    await page.waitForLoadState("networkidle");
    const input = page.locator("#image-upload");
    await input.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(input).toBeFocused();
    const outline = await page
      .locator("label", { has: input })
      .evaluate((label) => getComputedStyle(label).outlineStyle);
    expect(outline).toBe("solid");
  });

  test("upload exposes the canvas and live status", async ({ page }) => {
    await page.goto("/editor");
    await uploadTinyImage(page);

    await expect(
      page.getByRole("application", { name: "Processed image canvas" }),
    ).toBeVisible();
    await expect(page.locator('[aria-live="polite"]')).toContainText(
      "Rendered image is ready",
    );
  });

  test("canvas supports keyboard zoom, pan, and reset", async ({ page }) => {
    await page.goto("/editor");
    await uploadTinyImage(page);

    const canvas = page.getByRole("application", {
      name: "Processed image canvas",
    });
    await canvas.focus();

    const live = page.locator('[aria-live="polite"]');
    const readout = page.getByRole("button", { name: /^Zoom: / });
    await expect(readout).toHaveText(/^Zoom: Fit \d/);

    // Out from the fit, then to the presets, measured in screen pixels.
    await page.keyboard.press("-");
    await expect(live).toContainText(/^Zoom \d+[%×]\.$/);
    await page.keyboard.press("1");
    await expect(live).toHaveText("Zoom 1:1.");
    await expect(readout).toHaveText("Zoom: 1:1");
    await page.keyboard.press("=");
    await expect(live).toHaveText("Zoom 125%.");

    await page.keyboard.press("ArrowRight");
    await expect(page.locator('[aria-live="polite"]')).toContainText(
      "Canvas panned right.",
    );

    await page.keyboard.press("0");
    await expect(live).toContainText("Zoom to fit");
    await expect(readout).toHaveText(/^Zoom: Fit \d/);
  });

  test("icon-only canvas buttons have accessible names", async ({ page }) => {
    await page.goto("/editor");
    await uploadTinyImage(page);

    for (const name of ["Zoom in", "Zoom out", "Undo", "Redo"]) {
      await expect(page.getByRole("button", { name })).toBeVisible();
    }
    const compare = page.getByRole("group", { name: "Compare" });
    for (const name of ["Original", "Split", "Result"]) {
      await expect(compare.getByRole("button", { name })).toBeVisible();
    }
  });

  test("dithered editor with every control enabled has no axe violations", async ({
    page,
  }) => {
    await page.goto("/editor");
    await uploadTinyImage(page);
    await expect(
      page.getByRole("button", { name: "Reset", exact: true }),
    ).toBeVisible();
    // The view buttons stay faded until the first render is in.
    await expect(page.locator('[aria-live="polite"]')).toContainText(
      "Rendered image is ready",
    );
    for (const title of [
      "More options for the dither",
      "More filters",
      "More options for color",
      "Tile and print size",
    ]) {
      await pressFold(page, title);
    }
    // The ones that wait for a choice elsewhere.
    await page.getByRole("button", { name: "3 colors" }).click();
    await page.getByRole("checkbox", { name: "Knock out a color" }).click();
    await page.getByRole("checkbox", { name: "Print size" }).click();
    const panel = page.getByRole("region", { name: "Control panel" });
    await expect(panel.getByRole("slider", { disabled: true })).toHaveCount(0);

    await expectNoAccessibilityViolations(page);
  });

  test("palette controls and the save dialog have no axe violations", async ({
    page,
  }) => {
    await page.goto("/editor");
    await uploadTinyImage(page);
    await page.getByRole("button", { name: "Palette", exact: true }).click();
    await page.getByRole("button", { name: "Edit colors" }).click();
    await expectNoAccessibilityViolations(page);

    await page.getByRole("button", { name: "Export", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Export" })).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });

  test("seed, threshold and linear light have no axe violations", async ({
    page,
  }) => {
    await page.goto("/editor?algorithm=random-dither");
    await uploadTinyImage(page);
    await expect(page.getByRole("button", { name: "Reroll" })).toBeVisible();
    await pressFold(page, "More options for the dither");
    await page.getByRole("checkbox", { name: "Linear light" }).check();
    await expectNoAccessibilityViolations(page);
  });

  test("the mixing hint, a saved look and the hidden panel have no axe violations", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/editor?algorithm=yliluoma");
    await uploadTinyImage(page);
    await expect(
      page.getByRole("button", { name: "Use PICO-8" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Save look" }).click();
    await page.getByLabel("Look name").fill("Mine");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Save look" })).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Mine", exact: true }),
    ).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await page.getByRole("button", { name: "Control panel" }).click();
    await expect(
      page.getByRole("region", { name: "Control panel" }),
    ).toBeHidden();
    await expectNoAccessibilityViolations(page);
  });

  test("ASCII controls and the text export have no axe violations", async ({
    page,
  }) => {
    await page.goto("/editor?algorithm=edge-ascii&palette=gameboy");
    await uploadTinyImage(page);
    await page.getByRole("combobox", { name: "Character set" }).click();
    await page.getByRole("option", { name: "Custom" }).click();
    await expect(
      page.getByRole("textbox", { name: "Your characters" }),
    ).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await page.getByRole("button", { name: "Export", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Export" });
    await dialog.getByRole("button", { name: "Text", exact: true }).click();
    await expect(
      dialog.getByRole("button", { name: "Save text" }),
    ).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });

  test("a list's highlighted row reads, year included", async ({ page }) => {
    await page.goto("/editor");
    await uploadTinyImage(page);
    await page.getByRole("combobox", { name: "Algorithm" }).click();
    const row = page.getByRole("option", { name: "Floyd–Steinberg" });
    await expect(row).toBeFocused();
    await expect(row).toContainText("1976");
    const { violations, passes } = await new AxeBuilder({ page })
      .include('[role="option"]:focus')
      .withRules(["color-contrast"])
      .analyze();
    expect(violations).toEqual([]);
    expect(passes).toHaveLength(1);
  });

  test("the crop window has no axe violations", async ({ page }) => {
    await page.goto("/editor");
    await uploadTinyImage(page);
    await page.getByRole("button", { name: /^Image menu/ }).click();
    await page.getByRole("button", { name: "Crop and rotate…" }).click();
    const tool = page.getByRole("dialog", { name: "Crop and rotate" });
    await expect(tool).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await tool.getByRole("button", { name: "Rotate right" }).click();
    await expect(tool.getByRole("button", { name: "Reset" })).toBeEnabled();
    await expectNoAccessibilityViolations(page);
  });

  test("the question before leaving has no axe violations", async ({
    page,
  }) => {
    await page.goto("/editor");
    await uploadTinyImage(page);
    await page.getByRole("link", { name: "PixelSynth home" }).click();
    await expect(
      page.getByRole("alertdialog", { name: "Leave without saving?" }),
    ).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });

  test("CMYK controls have no axe violations", async ({ page }) => {
    await page.goto("/editor?algorithm=halftone");
    await uploadTinyImage(page);
    await page.getByRole("button", { name: "CMYK", exact: true }).click();
    await expect(page.getByRole("list", { name: "Inks" })).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });

  test("the share settings popover has no axe violations", async ({ page }) => {
    await page.goto("/editor");
    await uploadTinyImage(page);
    await page.getByRole("button", { name: "Share settings" }).click();
    await expect(page.getByLabel("Settings link")).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });

  test("the palette import popover has no axe violations", async ({ page }) => {
    await page.goto("/editor");
    await uploadTinyImage(page);
    await page.getByRole("button", { name: "Palette", exact: true }).click();
    await page.getByRole("button", { name: "Import", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Import a palette" });
    await expect(dialog.getByLabel("Colors")).toBeFocused();
    // An error state too: the alert and the invalid field.
    await dialog.getByLabel("Colors").fill("no colors");
    await dialog.getByRole("button", { name: "Import colors" }).click();
    await expect(dialog.getByRole("alert")).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });

  test("the editor in Portuguese has no axe violations, its windows open", async ({
    page,
  }) => {
    await page.goto("/pt-br/editor?sample=1&algorithm=halftone");
    await expect(page.locator('[aria-live="polite"]')).toContainText(
      "A imagem está pronta",
    );
    for (const title of [
      "Mais opções do dithering",
      "Mais filtros",
      "Mais opções de cor",
      "Repetição e impressão",
    ]) {
      await pressFold(page, title);
    }
    await page.getByRole("button", { name: "CMYK", exact: true }).click();
    await page.getByRole("checkbox", { name: "Tamanho de impressão" }).click();
    await expect(page.getByRole("list", { name: "Tintas" })).toBeVisible();
    await expectNoAccessibilityViolations(page);

    for (const name of [
      "Ajuda do editor",
      "Compartilhar ajustes",
      "Exportar",
    ]) {
      await page.getByRole("button", { name, exact: true }).click();
      await expect(page.getByRole("dialog", { name })).toBeVisible();
      await expectNoAccessibilityViolations(page);
      await page.keyboard.press("Escape");
    }
  });

  test("slider values can be reset from the keyboard", async ({ page }) => {
    await page.goto("/editor");
    await uploadTinyImage(page);
    // The sliders only take keys once the image is in.
    await expect(
      page.getByRole("button", { name: "Reset", exact: true }),
    ).toBeVisible();

    const contrast = page.getByRole("slider", { name: "Contrast" });
    await contrast.focus();
    await page.keyboard.press("ArrowRight");
    await expect(contrast).toHaveAttribute("aria-valuetext", "0.01");

    await page
      .getByRole("button", { name: "Reset contrast to default" })
      .press("Enter");
    await expect(contrast).toHaveAttribute("aria-valuetext", "0.00");
    // The button went; the focus didn't.
    await expect(contrast).toBeFocused();
  });

  test("the home's stage and its GIF work without a pointer", async ({
    page,
  }) => {
    // The GIF only plays (and offers Pause) when motion is welcome.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const stage = page.getByRole("region", { name: /^Turn any image into/ });

    await stage.getByRole("radio", { name: "Ink" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(stage.getByRole("radio", { name: "Dots" })).toBeChecked();
    // From the word, straight to its controls.
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    const size = stage.getByRole("slider", { name: "Screen size" });
    await expect(size).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(size).toHaveAttribute("aria-valuetext", "9 px");
    await expect(stage.locator("canvas")).toBeVisible();
    await expectNoAccessibilityViolations(page);

    await page
      .getByRole("button", { name: "Pause the animation" })
      .first()
      .press("Enter");
    await expect(
      page.getByRole("button", { name: "Play the animation" }).first(),
    ).toBeVisible();
  });
});

test.describe("accessibility on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const route of [
    "/",
    "/editor",
    "/effects",
    "/effects/cmyk-halftone",
    "/algorithms",
    "/algorithms/bayer-4-4",
    "/algorithms/edge-ascii",
    "/palettes",
    "/palettes/cga",
    "/gallery",
    "/gallery/horse-in-motion",
    "/pt-br",
    "/pt-br/editor",
    "/pt-br/efeitos/arte-ascii",
  ]) {
    test(`has no axe violations on ${route}`, async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      await expectNoAccessibilityViolations(page);
    });
  }
});
