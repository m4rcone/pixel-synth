// Photographs the editor for the home page: a gallery work open in a window
// tall enough for the whole panel, and the same on a phone. Run it again when
// the editor's looks change, with the site already running:
//
//   BASE_URL=http://localhost:3000 node scripts/editor-shot.mjs
//
// It takes them in every language, or only in the ones it is given (`en`,
// `pt-br`). The pictures' sizes are in src/lib/editor-shot.ts, which a unit
// test checks against the files.
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { writePictureVersions } from "./picture-versions.mjs";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const WORK = "?work=kickflip";
/** Where the editor is in each language, and what it calls what this uses. */
const EDITORS = {
  en: {
    page: "/editor",
    folder: "public/editor",
    exports: "Export",
    outputSize: "Output size",
  },
  "pt-br": {
    page: "/pt-br/editor",
    folder: "public/editor/pt-br",
    exports: "Exportar",
    outputSize: "Tamanho de saída",
  },
};
const asked = process.argv.slice(2);
const editors = (asked.length ? asked : Object.keys(EDITORS)).map(
  (language) => {
    if (!(language in EDITORS)) throw new Error(`No editor in ${language}`);
    return EDITORS[language];
  },
);
/** As wide as the site's column; as tall as the panel. */
const DESKTOP = { width: 1280, height: 1314 };
/** The work's width there: it fits the canvas enlarged twice. */
const OUTPUT = 440;
const PHONE = { width: 390, height: 780 };

const browser = await chromium.launch();

async function shoot(editor, name, viewport, density, prepare) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: density,
    isMobile: name === "phone",
    hasTouch: name === "phone",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  await page.goto(base + editor.page + WORK);
  await page
    .getByRole("button", { name: editor.exports, exact: true })
    .waitFor();
  await prepare?.(page, editor);
  // The toast that says the work opened, and the badge of a development
  // server.
  await page.addStyleTag({
    content: 'nextjs-portal, [role="status"].fixed { display: none }',
  });
  await page.waitForTimeout(1500);
  const file = join(
    editor.folder,
    `${name}${density > 1 ? `@${density}x` : ""}.webp`,
  );
  mkdirSync(dirname(file), { recursive: true });
  const { width, height, size } = await sharp(await page.screenshot())
    .webp({ lossless: true, effort: 6 })
    .toFile(file);
  console.log(`→ ${file} ${width} × ${height}, ${Math.round(size / 1024)} KB`);
  await context.close();
}

const resize = async (page, { outputSize }) => {
  const field = page.getByRole("spinbutton", { name: outputSize });
  await field.fill(String(OUTPUT));
  await field.press("Enter");
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.activeElement?.blur());
};
await Promise.all(
  editors.flatMap((editor) => [
    shoot(editor, "desktop", DESKTOP, 1, resize),
    shoot(editor, "desktop", DESKTOP, 2, resize),
    shoot(editor, "phone", PHONE, 2),
  ]),
);
await browser.close();
writePictureVersions();
