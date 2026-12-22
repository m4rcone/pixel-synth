// Photographs the editor for the home page: a gallery work open in a window
// tall enough for the whole panel, and the same on a phone. Run it again when
// the editor's looks change, with the site already running:
//
//   BASE_URL=http://localhost:3000 node scripts/editor-shot.mjs
//
// The pictures' sizes are in src/lib/editor-shot.ts, which a unit test checks
// against the files.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { writePictureVersions } from "./picture-versions.mjs";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const out = join(process.cwd(), "public/editor");
const LINK = "/editor?work=kickflip";
/** As wide as the site's column; as tall as the panel. */
const DESKTOP = { width: 1280, height: 1314 };
/** The work's width there: it fits the canvas enlarged twice. */
const OUTPUT = 440;
const PHONE = { width: 390, height: 780 };

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();

async function shoot(name, viewport, density, prepare) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: density,
    isMobile: name === "phone",
    hasTouch: name === "phone",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  await page.goto(base + LINK);
  await page.getByRole("button", { name: "Export", exact: true }).waitFor();
  await prepare?.(page);
  // The toast that says the work opened, and the badge of a development
  // server.
  await page.addStyleTag({
    content: 'nextjs-portal, [role="status"].fixed { display: none }',
  });
  await page.waitForTimeout(1500);
  const file = `${name}${density > 1 ? `@${density}x` : ""}.webp`;
  const { width, height, size } = await sharp(await page.screenshot())
    .webp({ lossless: true, effort: 6 })
    .toFile(join(out, file));
  console.log(
    `→ /editor/${file} ${width} × ${height}, ${Math.round(size / 1024)} KB`,
  );
  await context.close();
}

const resize = async (page) => {
  const field = page.getByRole("spinbutton", { name: "Output size" });
  await field.fill(String(OUTPUT));
  await field.press("Enter");
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.activeElement?.blur());
};
await Promise.all([
  shoot("desktop", DESKTOP, 1, resize),
  shoot("desktop", DESKTOP, 2, resize),
  shoot("phone", PHONE, 2),
]);
await browser.close();
writePictureVersions();
