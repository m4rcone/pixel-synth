import { expect, test } from "@playwright/test";
import { EFFECTS } from "../src/lib/effects";
import { HUNG_WORKS, hungPicture } from "../src/lib/gallery-wall";
import { pictureUrl } from "../src/lib/picture-url";
import { workOriginal, WORKS, worksWith } from "../src/lib/works";

/** The works beside one, in the order they hang. */
const neighbors = (slug: string) => {
  const at = HUNG_WORKS.findIndex((work) => work.slug === slug);
  const beside = (step: number) =>
    HUNG_WORKS[(at + step + HUNG_WORKS.length) % HUNG_WORKS.length];
  return { previous: beside(-1), next: beside(1) };
};

test("the gallery filters its works by effect", async ({ page }) => {
  await page.goto("/gallery");
  await page.waitForLoadState("networkidle");
  // The last place on the wall is for one of the visitor's.
  const works = page
    .getByRole("region", { name: "Works" })
    .getByRole("listitem")
    .filter({ hasNotText: "This place is for one of yours" });
  await expect(works).toHaveCount(WORKS.length);

  const filters = page.getByRole("group", { name: "Show works by effect" });
  for (const { id, name: names } of EFFECTS) {
    const name = names.en;
    await filters.getByRole("button", { name: new RegExp(`^${name}`) }).click();
    await expect(works, name).toHaveCount(worksWith(id).length);
  }
  const {
    id,
    name: { en: name },
  } = EFFECTS.at(-1)!;
  for (const work of worksWith(id)) {
    await expect(
      page.getByRole("heading", { name: work.title, exact: true }),
    ).toBeVisible();
  }
  await expect(
    page.getByRole("status").filter({ hasText: /^Showing/ }),
  ).toContainText(new RegExp(`${worksWith(id).length}.*${name}`, "i"));

  await filters.getByRole("button", { name: /^All/ }).click();
  await expect(works).toHaveCount(WORKS.length);
});

test("the pointer over a work uncovers the picture it was made from", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.waitForLoadState("networkidle");
  const work = HUNG_WORKS[0];
  const tile = page
    .locator("li")
    .filter({ has: page.locator(`a[href="/gallery/${work.slug}"]`) });
  const original = tile.locator(
    `img[src="${pictureUrl(workOriginal(work).src)}"]`,
  );
  await expect(original).toHaveCount(0);
  await tile.hover();
  await expect(original).toHaveClass(/stage-in/);
  await page.mouse.move(0, 0);
  await expect(original).toHaveCount(0);

  // On a narrower wall, where the work hangs smaller than it is, both do.
  await page.setViewportSize({ width: 1024, height: 768 });
  await tile.hover();
  await expect(original).toHaveClass(/stage-in/);
  const picture = await tile.getByRole("img").boundingBox();
  expect(picture!.width).toBeLessThan(hungPicture(work).width);
  expect(await original.boundingBox()).toEqual(picture);
});

test("a work's page shows the result, its original and its neighbors", async ({
  page,
}) => {
  await page.goto("/gallery/v8");
  await page.waitForLoadState("networkidle");
  await expect(
    page.getByRole("heading", { level: 1, name: "V8" }),
  ).toBeVisible();
  const work = page.getByRole("article", { name: "V8" });
  const result = work.getByRole("img", { name: /^The grille .+ in CMYK$/ });
  await expect(result).toHaveAttribute("src", pictureUrl("/gallery/v8.png"));
  await expect(work.getByText("760 × 570 px at 1×")).toBeVisible();

  // The editor's own three views, and its divider.
  const views = work.getByRole("group", { name: "Compare" });
  await views.getByRole("button", { name: "Original" }).click();
  await expect(
    work.getByRole("img", { name: /, before the effect$/ }),
  ).toBeVisible();
  await expect(result).toHaveCount(0);
  await views.getByRole("button", { name: "Split" }).click();
  await expect(result).toBeVisible();
  const divider = work.getByRole("slider", {
    name: "Compare with the original",
  });
  await divider.press("End");
  await expect(divider).toHaveAttribute("aria-valuetext", "100% original");

  // The download is named like the editor's own export.
  await expect(
    work.getByRole("link", { name: "Download PNG" }),
  ).toHaveAttribute("download", "v8-halftone-cmyk.png");

  const { next } = neighbors("v8");
  await work.getByRole("link", { name: `Next work: ${next.title}` }).click();
  await expect(page).toHaveURL(new RegExp(`/gallery/${next.slug}$`));
});

test("the first and last works link around", async ({ page }) => {
  const first = HUNG_WORKS[0];
  const last = HUNG_WORKS.at(-1)!;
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
  await page.waitForLoadState("networkidle");
  const work = page.getByRole("article", { name: "Horse in motion" });
  const picture = work.getByRole("img", { name: /in the Game Boy palette$/ });
  await expect(picture).toHaveAttribute(
    "src",
    pictureUrl("/gallery/horse-in-motion.gif"),
  );
  await work.getByRole("button", { name: "Pause the animation" }).click();
  await expect(picture).toHaveAttribute(
    "src",
    /^\/gallery\/horse-in-motion.*\.png\?v=/,
  );
  await expect(
    work.getByRole("button", { name: "Play the animation" }),
  ).toBeVisible();
  await expect(
    work.getByRole("link", { name: "Download GIF" }),
  ).toHaveAttribute("download", "horse-in-motion-bayer-4-4-gameboy.gif");
});

test("a work's settings go to the editor with the visitor's image", async ({
  page,
}) => {
  await page.goto("/gallery/kickflip");
  await page
    .getByRole("article", { name: "Kickflip" })
    .getByLabel("Use on my image")
    .setInputFiles("tests/fixtures/sphere-250.png");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  await expect(page.getByRole("button", { name: /^Image menu/ })).toContainText(
    "sphere-250.png",
  );
  await expect(page.getByRole("combobox", { name: "Algorithm" })).toHaveText(
    "Halftone",
  );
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
  await page.getByRole("link", { name: "V8", exact: true }).click();
  await expect(page).toHaveURL(/\/gallery\/v8$/);
  await page.getByRole("link", { name: "Open in the editor" }).click();

  // The link's ?work= leaves the address, so Back won't open it again.
  await expect(page).toHaveURL(/\/editor$/);
  const toast = page
    .getByRole("status")
    .filter({ hasText: "Image and settings replaced." });
  await expect(toast).toBeVisible();
  await expect(algorithm).toHaveText("Halftone");
  await expect(file).toContainText("v8.jpg");
  await expect(live).toContainText("Rendered image is ready");

  await toast.getByRole("button", { name: "Undo" }).click();
  await expect(algorithm).toHaveText("Atkinson");
  await expect(file).not.toContainText("v8");
});

test("?work= opens a work in the empty editor", async ({ page }) => {
  await page.goto("/editor?work=whiskers");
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
  // The site's pictures link here. Opened straight (a new tab, a reload), the
  // work can load before the link's settings reach the editor.
  await page.goto("/editor?work=marble&algorithm=line-screen&palette=gameboy");
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Rendered image is ready",
  );
  await expect(page).toHaveURL(
    /\/editor\?algorithm=line-screen&palette=gameboy$/,
  );
  await expect(
    page.getByRole("spinbutton", { name: "Output size" }),
  ).toHaveValue("960");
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
