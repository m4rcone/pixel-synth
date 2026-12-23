import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { localePath } from "../src/i18n/paths";
import { PAGES } from "../src/lib/__tests__/site-pages";
import { canvasColors, canvasPrint, imageFile } from "./helpers";

// The site in Portuguese, and the way from one language to the other. What
// the pages and the editor do has specs of its own, in English: here, that
// Portuguese is there at every step of the main path.

const SPHERE = "tests/fixtures/sphere-250.png";

const live = (page: Page) => page.locator('[aria-live="polite"]');
const language = (page: Page) =>
  page.evaluate(() => document.documentElement.lang);

async function openSample(page: Page, query = "") {
  await page.goto(`/pt-br/editor?sample=1${query}`);
  await expect(live(page)).toContainText("A imagem está pronta");
}

test("every page links to itself in the other language", async ({
  request,
}) => {
  // Two hundred pages: a development server renders each on request.
  test.setTimeout(240_000);
  /** Where the page at `path` says it is in the other language. */
  const other = async (path: string, name: string) => {
    const html = await (await request.get(path)).text();
    const links = html.matchAll(/<a ([^>]*)>([^<]*)<\/a>/g);
    return new Set(
      [...links]
        .filter(([, , text]) => text === name)
        .map(([, attributes]) => attributes.match(/href="([^"]*)"/)![1]),
    );
  };
  for (const path of PAGES) {
    // The editor's is in its help and its menu, drawn as they open.
    if (path === "/editor") continue;
    const portuguese = localePath("pt-br", path);
    expect(await other(path, "Português"), path).toEqual(new Set([portuguese]));
    expect(await other(portuguese, "English"), portuguese).toEqual(
      new Set([path]),
    );
  }
});

test("no page in one language leads to one in the other", async ({
  request,
}) => {
  test.setTimeout(240_000);
  for (const path of PAGES) {
    const html = await (await request.get(localePath("pt-br", path))).text();
    const english = [...html.matchAll(/<a ([^>]*)>([^<]*)/g)]
      .map(([, attributes, text]) => ({
        href: attributes.match(/href="(\/[^"]*)"/)?.[1],
        text,
      }))
      .filter(
        ({ href, text }) =>
          href &&
          !href.startsWith("/pt-br") &&
          // A file, and the link that is there to change the language.
          !href.includes(".") &&
          text !== "English",
      );
    expect(english, path).toEqual([]);
  }
});

test("a page changes language, and the links go on in it", async ({ page }) => {
  await page.goto("/effects/halftone");
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Português" })
    .click();
  await expect(page).toHaveURL(/\/pt-br\/efeitos\/reticula$/);
  expect(await language(page)).toBe("pt-BR");
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText("Transforme uma foto em pontos de retícula");

  await page
    .getByRole("navigation", { name: "Principal" })
    .getByRole("link", { name: "Efeitos" })
    .click();
  await expect(page).toHaveURL(/\/pt-br\/efeitos$/);
  await expect(title).toHaveText(/ efeitos$/);

  // To a page whose address changes its name too, and back to its own.
  await page.goto("/pt-br/algoritmos");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Ruído azul", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/pt-br\/algoritmos\/ruido-azul$/);
  await expect(title).toHaveText("Dithering com ruído azul");
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "English" })
    .click();
  await expect(page).toHaveURL(/\/algorithms\/blue-noise$/);
  expect(await language(page)).toBe("en");
  await expect(title).toHaveText("Blue Noise dithering");
});

test("the libraries work in Portuguese", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const status = (text: string) =>
    page.getByRole("status").filter({ hasText: text });

  await page.goto("/pt-br/algoritmos");
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("group", { name: "Mostrar algoritmos" })
    .getByRole("button", { name: /^Ordenados/ })
    .click();
  await expect(status("Mostrando")).toHaveText(
    "Mostrando 7 algoritmos: Ordenados",
  );
  const demo = page.getByRole("region", {
    name: "Difusão de erro, um pixel por vez",
  });
  await demo.getByRole("figure").scrollIntoViewIfNeeded();
  await demo.getByRole("button", { name: "Pausar a varredura" }).click();
  await demo.getByRole("button", { name: "Atkinson" }).click();
  await expect(
    demo.getByRole("img", { name: /Difusão de erro: Atkinson\./ }),
  ).toBeVisible();

  await page.goto("/pt-br/paletas/game-boy");
  await page.waitForLoadState("networkidle");
  const codes = page.getByRole("region", { name: "Códigos hex" });
  await codes
    .getByRole("list", { name: "Cores da paleta Game Boy" })
    .getByRole("button")
    .first()
    .click();
  await expect(status("#0F380F")).toBeAttached();
  await codes.getByRole("button", { name: "Copiar as 4" }).last().click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe("#181818\n#4A5138\n#8C926B\n#C5CAA4");
  // The names of the colors go into the file, accents and all.
  await page.goto("/pt-br/paletas/cianotipo");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Baixar o .gpl" }).click();
  expect(readFileSync(await (await download).path(), "utf8")).toMatch(
    /^GIMP Palette\nName: Cianótipo\n[^]*\tAzul da Prússia\n/,
  );
});

test("a gallery work goes to the Portuguese editor", async ({ page }) => {
  await page.goto("/pt-br/galeria");
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("group", { name: "Mostrar obras por efeito" })
    .getByRole("button", { name: /^Pixel art/ })
    .click();
  await page.getByRole("link", { name: "Bigodes", exact: true }).click();
  await expect(page).toHaveURL(/\/pt-br\/galeria\/whiskers$/);
  const work = page.getByRole("article", { name: "Bigodes" });
  await work
    .getByRole("group", { name: "Comparar" })
    .getByRole("button", { name: "Dividir" })
    .click();
  await work
    .getByRole("slider", { name: "Comparar com o original" })
    .press("End");
  await expect(work.getByRole("link", { name: "Baixar PNG" })).toHaveAttribute(
    "download",
    "whiskers-bayer-4-4-gameboy.png",
  );

  await work.getByRole("link", { name: "Abrir no editor" }).click();
  await expect(page).toHaveURL(/\/pt-br\/editor$/);
  await expect(live(page)).toContainText("A imagem está pronta");
  await expect(page.getByRole("combobox", { name: "Paleta" })).toContainText(
    "Game Boy",
  );
});

test("an address under /pt-br that leads nowhere says so in Portuguese", async ({
  page,
}) => {
  const response = await page.goto("/pt-br/nao-existe");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { level: 1, name: "Esta página não existe" }),
  ).toBeVisible();
  expect(await language(page)).toBe("pt-BR");
  await expect(page).toHaveTitle("Página não encontrada | PixelSynth");
  await expect(page.locator("#requested-path")).toHaveText("/pt-br/nao-existe");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Ir para a página inicial" })
    .click();
  await expect(page).toHaveURL(/\/pt-br$/);
});

test("the home's stage goes to the Portuguese editor as it was left", async ({
  page,
}) => {
  await page.goto("/pt-br");
  const stage = page.getByRole("region", { name: /^Transforme qualquer/ });
  await stage
    .locator("label")
    .filter({ hasText: /^letras$/i })
    .click();
  await stage.getByRole("textbox", { name: "Seu texto" }).fill("maçã");
  await expect(stage.locator("canvas")).toBeVisible();
  await stage
    .getByLabel("Escolher imagem")
    .setInputFiles(
      await imageFile("rampa.png", 480, 320, (x) => [x / 2, x / 2, x / 2]),
    );
  await expect(page).toHaveURL(/\/pt-br\/editor\?s=[\w-]+$/);
  await expect(live(page)).toContainText("A imagem está pronta");
  await expect(page.getByRole("combobox", { name: "Algoritmo" })).toHaveText(
    "ASCII",
  );
  await expect(page.getByRole("textbox", { name: "Seu texto" })).toHaveValue(
    "maçã ",
  );
});

test("the editor works in Portuguese, from the image to the file", async ({
  page,
}) => {
  await page.goto("/pt-br/editor");
  const upload = page.locator("#image-upload");
  await upload.setInputFiles({
    name: "marca.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"),
  });
  await expect(
    page.getByRole("alert").filter({ hasText: "Arquivos SVG não são aceitos" }),
  ).toBeVisible();
  await upload.setInputFiles(SPHERE);
  await expect(live(page)).toContainText("A imagem está pronta");

  // The catalog's decades are in English: "1880s".
  await page.getByRole("combobox", { name: "Algoritmo" }).click();
  await expect(
    page.getByRole("option", { name: "Retícula", exact: true }),
  ).toContainText("anos 1880");
  await page.keyboard.press("Escape");

  // Values are read, and typed, with a decimal comma.
  const contrast = page.getByRole("slider", { name: "Contraste" });
  await expect(contrast).toHaveAttribute("aria-valuetext", "0,00");
  await contrast.focus();
  await page.keyboard.type("0,25");
  await page.keyboard.press("Enter");
  await expect(contrast).toHaveAttribute("aria-valuetext", "0,25");
  await expect(contrast).toHaveAttribute("aria-valuenow", "0.25");
  await page.getByRole("button", { name: "Desfazer", exact: true }).click();
  await expect(contrast).toHaveAttribute("aria-valuetext", "0,00");

  await page.getByRole("button", { name: "Paleta", exact: true }).click();
  await page.getByRole("combobox", { name: "Paleta" }).click();
  await page.getByRole("option", { name: "4 tons de cinza" }).click();
  await expect(page.getByText("4 cores", { exact: true })).toBeVisible();
  await expect.poll(async () => (await canvasColors(page)).length).toBe(4);

  await page.getByRole("button", { name: "Exportar", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Exportar" });
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: /^Salvar PNG/ }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^sphere-250-.*\.png$/);
  expect(
    readFileSync(await file.path())
      .subarray(1, 4)
      .toString(),
  ).toBe("PNG");
});

test("a link to the settings opens the Portuguese editor", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openSample(page, "&algorithm=bayer-4-4");
  await page.getByRole("button", { name: "Compartilhar ajustes" }).click();
  await page.getByRole("button", { name: "Copiar link" }).click();
  await expect(page.getByText("Link copiado", { exact: true })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(link).pathname).toBe("/pt-br/editor");

  await page.goto(link);
  await page.locator("#image-upload").setInputFiles(SPHERE);
  await expect(live(page)).toContainText("A imagem está pronta");
  await expect(page.getByRole("combobox", { name: "Algoritmo" })).toHaveText(
    "Bayer 4×4",
  );
});

test("changing the language asks before dropping unsaved work", async ({
  page,
}) => {
  // The browser's own question would come on top of the page's.
  const asked: string[] = [];
  page.on("dialog", (dialog) => {
    asked.push(dialog.type());
    void dialog.accept();
  });
  await page.goto("/editor");
  await page.locator("#image-upload").setInputFiles(SPHERE);
  await expect(live(page)).toContainText("Rendered image is ready");

  const help = page.getByRole("button", { name: "Editor help" });
  const portuguese = page.getByRole("link", { name: "Português" });
  await help.click();
  await portuguese.click();
  const question = page.getByRole("alertdialog", {
    name: "Leave without saving?",
  });
  await question.getByRole("button", { name: "Stay" }).click();
  await expect(question).toBeHidden();
  await expect(page).toHaveURL(/\/editor$/);
  await expect(page.getByRole("button", { name: /^Image menu/ })).toContainText(
    "sphere-250.png",
  );

  if (!(await portuguese.isVisible())) await help.click();
  await portuguese.click();
  await question.getByRole("button", { name: "Leave" }).click();
  await expect(page).toHaveURL(/\/pt-br\/editor$/);
  await expect(page.getByText("Solte uma imagem").first()).toBeVisible();
  expect(await language(page)).toBe("pt-BR");
  expect(asked).toEqual([]);

  // And the other way, from the menu a narrower bar leaves it in.
  await page.locator("#image-upload").setInputFiles(SPHERE);
  await expect(live(page)).toContainText("A imagem está pronta");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: /^Menu da imagem/ }).click();
  await page.getByRole("link", { name: "English" }).click();
  await page
    .getByRole("alertdialog", { name: "Sair sem salvar?" })
    .getByRole("button", { name: "Sair" })
    .click();
  await expect(page).toHaveURL(/\/editor$/);
  await expect(page).not.toHaveURL(/pt-br/);
  expect(asked).toEqual([]);
});

test("the characters take accents, typed before their letter too", async ({
  page,
}) => {
  await openSample(page, "&algorithm=ascii");
  await page.getByRole("combobox", { name: "Caracteres" }).click();
  await page.getByRole("option", { name: "Seu texto" }).click();
  const text = page.getByRole("textbox", { name: "Seu texto" });
  const plain = await (async () => {
    await text.fill("agua");
    await expect(live(page)).toContainText("A imagem está pronta");
    return canvasPrint(page);
  })();

  // As a Mac's keyboard types them: the accent waits in the field, not yet
  // a letter, until the letter comes.
  await text.fill("");
  await text.focus();
  const keyboard = await page.context().newCDPSession(page);
  await keyboard.send("Input.imeSetComposition", {
    text: "´",
    selectionStart: 1,
    selectionEnd: 1,
  });
  await expect(text).toHaveValue("´");
  await keyboard.send("Input.insertText", { text: "á" });
  await page.keyboard.type("gua");
  await expect(text).toHaveValue("água");
  await text.press("Enter");
  await expect
    .poll(() => canvasPrint(page), { message: "the accent is drawn" })
    .not.toBe(plain);

  // One step of history for the whole of it, and the file has it too.
  await page.getByRole("button", { name: "Exportar", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Exportar" });
  await dialog.getByRole("button", { name: "Texto", exact: true }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Salvar texto" }).click();
  const file = await (await download).path();
  expect(readFileSync(file, "utf8")).toContain("água");
});
