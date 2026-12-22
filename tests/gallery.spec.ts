import { expect, test } from "@playwright/test";
import { WORK_CATEGORIES, WORKS, worksIn } from "../src/lib/works";

const GREAT_WAVE = WORKS.findIndex((work) => work.slug === "the-great-wave");

test("the gallery filters its works by kind", async ({ page }) => {
  await page.goto("/gallery");
  await page.waitForLoadState("networkidle");
  const works = page
    .getByRole("region", { name: "Works" })
    .getByRole("article");
  await expect(works).toHaveCount(WORKS.length);

  const pixelArt = WORK_CATEGORIES.find(({ id }) => id === "pixel-art")!;
  const filters = page.getByRole("group", { name: "Show works" });
  await filters.getByRole("button", { name: /^Pixel art/ }).click();
  await expect(works).toHaveCount(worksIn(pixelArt.id).length);
  for (const work of worksIn(pixelArt.id)) {
    await expect(page.getByRole("article", { name: work.title })).toBeVisible();
  }
  await expect(
    page.getByRole("status").filter({ hasText: /^Showing/ }),
  ).toHaveText(`Showing ${worksIn(pixelArt.id).length} works: Pixel art`);

  await filters.getByRole("button", { name: /^All/ }).click();
  await expect(works).toHaveCount(WORKS.length);
});

test("a work's page shows the result, its original and its neighbors", async ({
  page,
}) => {
  await page.goto("/gallery/the-great-wave");
  await page.waitForLoadState("networkidle");
  await expect(
    page.getByRole("heading", { level: 1, name: "The Great Wave" }),
  ).toBeVisible();
  const picture = page.getByRole("img", { name: /^The Great Wave, / });
  await expect(picture).toHaveAttribute("src", "/gallery/the-great-wave.png");
  await expect(page.getByText(/^800 × 538 · shown /)).toBeVisible();

  await page
    .getByRole("group", { name: "Show" })
    .getByRole("button", { name: "Original" })
    .click();
  await expect(picture).toHaveAttribute(
    "src",
    "/gallery/originals/the-great-wave.jpg",
  );
  await expect(picture).toHaveAccessibleName(
    "The Great Wave, the source image before dithering",
  );

  // The download is named like the editor's own export.
  await expect(
    page.getByRole("link", { name: "Download PNG" }),
  ).toHaveAttribute("download", "the-great-wave-halftone-cmyk.png");

  const pager = page.getByRole("navigation", { name: "Works" });
  await expect(pager).toContainText(`${GREAT_WAVE + 1} of ${WORKS.length}`);
  const next = WORKS[GREAT_WAVE + 1];
  await pager.getByRole("link", { name: `Next work: ${next.title}` }).click();
  await expect(page).toHaveURL(new RegExp(`/gallery/${next.slug}$`));
});

test("the first and last works link around", async ({ page }) => {
  const first = WORKS[0];
  const last = WORKS[WORKS.length - 1];
  await page.goto(`/gallery/${first.slug}`);
  await expect(
    page.getByRole("link", { name: `Previous work: ${last.title}` }),
  ).toHaveAttribute("href", `/gallery/${last.slug}`);
  await page.goto(`/gallery/${last.slug}`);
  await expect(
    page.getByRole("link", { name: `Next work: ${first.title}` }),
  ).toHaveAttribute("href", `/gallery/${first.slug}`);
});

test("an animated work pauses on its first frame", async ({ page }) => {
  await page.goto("/gallery/horse-in-motion");
  const picture = page.getByRole("img", { name: /^Horse in motion, / });
  await expect(picture).toHaveAttribute("src", "/gallery/horse-in-motion.gif");
  await page.getByRole("button", { name: "Pause GIF" }).click();
  await expect(picture).toHaveAttribute(
    "src",
    /^\/gallery\/horse-in-motion.*\.png$/,
  );
  await expect(page.getByRole("button", { name: "Play GIF" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Download GIF" }),
  ).toHaveAttribute("download", "horse-in-motion-bayer-4-4-gameboy.gif");
});

test("Open in editor brings a work's settings, and Undo puts back the image before", async ({
  page,
}) => {
  const live = page.locator('[aria-live="polite"]');
  const algorithm = page.getByRole("combobox", { name: "Algorithm" });
  const file = page.getByRole("button", { name: /^Image menu/ });
  await page.goto("/editor?sample=1&algorithm=atkinson");
  await expect(live).toContainText("Rendered image is ready");
  await expect(algorithm).toHaveText("Atkinson");

  // Between the studio's pages the open image stays.
  await page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: "Gallery" })
    .click();
  await expect(page).toHaveURL(/\/gallery$/);
  await page.getByRole("link", { name: "The Great Wave", exact: true }).click();
  await expect(page).toHaveURL(/\/gallery\/the-great-wave$/);
  await page.getByRole("link", { name: "Open in editor" }).click();

  // The link's ?work= leaves the address, so Back won't open it again.
  await expect(page).toHaveURL(/\/editor$/);
  const toast = page
    .getByRole("status")
    .filter({ hasText: "Image and settings replaced." });
  await expect(toast).toBeVisible();
  await expect(algorithm).toHaveText("Halftone");
  await expect(file).toContainText("the-great-wave.jpg");
  await expect(live).toContainText("Rendered image is ready");

  await toast.getByRole("button", { name: "Undo" }).click();
  await expect(algorithm).toHaveText("Atkinson");
  await expect(file).not.toContainText("the-great-wave");
});

test("?work= opens a work in the empty editor", async ({ page }) => {
  await page.goto("/editor?work=overworld");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  await expect(page).toHaveURL(/\/editor$/);
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("160");
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Bayer 4×4",
  );
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "Game Boy",
  );
});

test("?work= with settings of its own opens the picture with them", async ({
  page,
}) => {
  // The landing's instrument links here. Opened straight (a new tab, a
  // reload), the work can load before the link's settings reach the editor.
  await page.goto("/editor?work=irises&algorithm=line-screen&palette=gameboy");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  await expect(page).toHaveURL(
    /\/editor\?algorithm=line-screen&palette=gameboy$/,
  );
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("757");
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Line Screen",
  );
  await expect(page.getByRole("combobox", { name: "Palette" })).toContainText(
    "Game Boy",
  );
  // What the canvas shows has them too: Game Boy green (its shades, or a
  // blend of them where the view scales it down), not the defaults' gray.
  await expect
    .poll(() =>
      page
        .getByRole("application")
        .locator("canvas")
        .evaluate((canvas: HTMLCanvasElement) => {
          const [r, g, b] = canvas
            .getContext("2d")!
            .getImageData(canvas.width >> 1, canvas.height >> 1, 1, 1).data;
          return g > r && g > b ? "green" : `${r},${g},${b}`;
        }),
    )
    .toBe("green");
});

test("an unknown work says so", async ({ page }) => {
  await page.goto("/editor?work=no-such-work");
  await expect(
    page.getByRole("alert").filter({ hasText: "isn’t in the gallery" }),
  ).toBeVisible();
});

test("the empty editor links to the whole gallery", async ({ page }) => {
  await page.goto("/editor");
  await expect(
    page.getByRole("link", {
      name: `All ${WORKS.length} works in the gallery`,
    }),
  ).toHaveAttribute("href", "/gallery");
});
