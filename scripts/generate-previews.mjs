// Regenerates every derived image with the real pipeline, so the site always
// shows what the editor produces:
//   public/samples/        the editor's sample image (a synthwave sunset,
//                          scripts/sample-scene.mjs) and its animation
//   public/specimens/      a CRT terminal on a table (specimen-scene.mjs)
//                          through every algorithm, and the picker's swatches
//                          (a gray ramp per algorithm, in one sprite)
//   public/bust/           the portrait the algorithms are compared on
//                          (src/lib/specimens.ts)
//   public/stage/          the home's stage: its photo and the five looks it
//                          opens with (src/lib/stage.ts)
//   public/figures/, public/palettes/
//                          the pages' figures (src/lib/figures.ts): the
//                          effects' recipes, a picture per palette, a print
//                          and its plates, a GIF dithered two ways
//   public/gallery/        the gallery's works (src/lib/works.ts) dithered
//                          with their recipes, the cards' pictures, and the
//                          animations' GIFs and first frames; and the drawn
//                          work's original (scripts/overworld-scene.mjs)
//   public/not-found-*.png the 404 page's picture (src/lib/not-found.ts)
//   src/data/*-palettes.json  the colors pictures take from themselves
//   src/app/icon.svg, favicon.ico, apple-icon.png and public/icons/
//                          the app icons, from the mark in src/lib/brand.ts
//
//   node scripts/generate-previews.mjs    everything, or one of these alone:
//     --icons  --not-found  --gallery  --figures  --stage  --specimens
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { deflateSync, crc32 } from "node:zlib";
import { createServer } from "vite";
import { makeSampleAnimation, makeSampleScene } from "./sample-scene.mjs";
import { makeSpecimen } from "./specimen-scene.mjs";
import { overworldSvg } from "./overworld-scene.mjs";

const root = process.cwd();

// --- Minimal PNG codec (8-bit RGBA, non-interlaced) -------------------------

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body) >>> 0);
  return Buffer.concat([length, body, crc]);
}

function encodePng({ data, width, height }) {
  // Always RGBA; opaque images compress almost as well as RGB.
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) {
    raw.set(
      data.subarray(y * width * 4, (y + 1) * width * 4),
      y * (width * 4 + 1) + 1,
    );
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** An .ico holding PNG images (supported everywhere since Windows Vista). */
function encodeIco(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = 6 + 16 * pngs.length;
  const entries = pngs.map(({ size, png }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size % 256, 0);
    entry.writeUInt8(size % 256, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...pngs.map(({ png }) => png)]);
}

const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * The mark in sheet white on the board, square: `cell` px per Bayer cell,
 * `margin` px around the 4×4 grid. Whole pixels at every size, so it stays
 * crisp.
 */
function renderMark(cells, colors, cell, margin) {
  const size = cell * 4 + margin * 2;
  const data = new Uint8ClampedArray(size * size * 4);
  const paper = hexRgb(colors.surface);
  const ink = hexRgb(colors.fg);
  const lit = new Set(cells.map(([x, y]) => `${x},${y}`));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const gx = Math.floor((x - margin) / cell);
      const gy = Math.floor((y - margin) / cell);
      const on =
        x >= margin &&
        y >= margin &&
        gx < 4 &&
        gy < 4 &&
        lit.has(`${gx},${gy}`);
      data.set([...(on ? ink : paper), 255], (y * size + x) * 4);
    }
  }
  return { data, width: size, height: size };
}

// --- Render -----------------------------------------------------------------

const server = await createServer({
  configFile: false,
  logLevel: "error",
  resolve: { alias: { "@": join(root, "src") } },
  server: { middlewareMode: true },
  appType: "custom",
});

/**
 * What the pictures start from: the editor's defaults over the whole of each
 * source, with characters at the font's own size. (The editor opens an image
 * at a size, and with characters, made for a screen.)
 */
async function loadDefaults() {
  const { DEFAULT_SETTINGS } = await server.ssrLoadModule(
    "/src/lib/editor/settings.ts",
  );
  const { ascii } = DEFAULT_SETTINGS;
  return { ...DEFAULT_SETTINGS, scale: 1, ascii: { ...ascii, size: 1 } };
}

/** The 404 page's picture, in the words it stands for. */
async function renderNotFound() {
  const sharp = await loadSharp();
  const { NOT_FOUND, notFoundSettings } = await server.ssrLoadModule(
    "/src/lib/not-found.ts",
  );
  const { renderPixels } = await server.ssrLoadModule(
    "/src/lib/editor/pipeline.ts",
  );
  for (const cut of NOT_FOUND) {
    const scene = join(root, "src/assets/not-found", `${cut.id}.jpg`);
    const { pixels } = renderPixels(
      await decodeImage(sharp(scene)),
      notFoundSettings(),
      { dither: true },
    );
    await writePng(cut.src, pixels, cut);
  }
}

/**
 * The gallery: every work dithered with its recipe from its original, at its
 * own resolution; the card's render where the work is larger than its card;
 * for an animation, its GIF and the first frames of the GIF and of the
 * original. The drawn work's original is drawn first. Pictures are decoded
 * with sharp, which comes with Next (its image optimizer).
 */
/** sharp, which Next installs: it reads the photos the pictures start from. */
async function loadSharp() {
  try {
    return (await import("sharp")).default;
  } catch {
    throw new Error(
      "The landing and the gallery need sharp, which Next installs.",
    );
  }
}

/** The RGBA pixels of a sharp image. */
async function decodeImage(image) {
  const { data, info } = await image
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length),
    width: info.width,
    height: info.height,
  };
}

async function renderGallery() {
  const sharp = await loadSharp();
  const {
    WORKS,
    isAnimated,
    workCard,
    workOriginal,
    workResult,
    workSettings,
  } = await server.ssrLoadModule("/src/lib/works.ts");
  const { hungPicture } = await server.ssrLoadModule(
    "/src/lib/gallery-wall.ts",
  );
  const { renderAnimation, renderPixels } = await server.ssrLoadModule(
    "/src/lib/editor/pipeline.ts",
  );
  const { decodeAnimation, encodeAnimation } = await server.ssrLoadModule(
    "/src/lib/editor/animation.ts",
  );
  // The editor's own encoder: a palette PNG where the colors allow, so a
  // work's PNG is the file the editor saves at 1×.
  const png = await server.ssrLoadModule("/src/lib/editor/png.ts");

  const file = (path) => join(root, "public", path.slice(1));
  const sameSize = (path, image, size) => {
    if (image.width !== size.width || image.height !== size.height) {
      throw new Error(
        `${path} is ${image.width} × ${image.height}, not ${size.width} × ${size.height}`,
      );
    }
  };
  /** Writes `pixels` as a PNG, enlarged `factor` times (nearest-neighbor). */
  const write = async (path, pixels, size, factor = 1) => {
    sameSize(
      path,
      { width: pixels.width * factor, height: pixels.height * factor },
      size,
    );
    const blob = await png.encodePng(pixels, factor);
    writeFileSync(file(path), Buffer.from(await blob.arrayBuffer()));
    console.log(`→ ${path}`);
  };
  const decode = (input) => decodeImage(sharp(input));

  // The renders go; the originals stay.
  const gallery = join(root, "public", "gallery");
  for (const name of readdirSync(gallery)) {
    if (name !== "originals") rmSync(join(gallery, name), { recursive: true });
  }
  const overworld = WORKS.find((work) => work.slug === "overworld");
  await write(
    workOriginal(overworld).src,
    await decode(Buffer.from(overworldSvg())),
    overworld.original,
  );

  for (const work of WORKS) {
    const original = workOriginal(work);
    const settings = workSettings(work);
    const result = workResult(work);
    // Enlarged for the gallery's wall, where its page enlarges it.
    const hung = hungPicture(work);
    const scale = hung.width / result.width;
    // The source and the work, each its first frame for an animation.
    let source;
    let dithered;
    if (isAnimated(work)) {
      const animation = decodeAnimation(readFileSync(file(original.src)));
      if (animation?.frames.length !== original.frames) {
        throw new Error(
          `${original.src} should have ${original.frames} frames`,
        );
      }
      source = animation.frames[0];
      sameSize(original.src, source, original);
      const { frames } = renderAnimation(animation.frames, settings, {
        dither: true,
      });
      for (const [path, factor] of [
        [result.src, 1],
        ...(hung.src === result.src ? [] : [[hung.src, scale]]),
      ]) {
        const { delays } = animation;
        writeFileSync(file(path), encodeAnimation(frames, delays, 0, factor));
        console.log(`→ ${path}`);
      }
      dithered = frames[0];
      await write(result.still, dithered, result);
      await write(original.still, source, original);
    } else {
      source = await decode(file(original.src));
      sameSize(original.src, source, original);
      dithered = renderPixels(source, settings, { dither: true }).pixels;
      await write(result.src, dithered, result);
    }
    if (hung.still !== result.still) {
      await write(hung.still, dithered, hung, scale);
    }
    // The card: the work enlarged, or rendered again at the card's size.
    const card = workCard(work);
    if (card.src !== result.still) {
      const pixels =
        card.enlarge > 1
          ? dithered
          : renderPixels(
              source,
              { ...settings, scale: card.scale },
              { dither: true },
            ).pixels;
      await write(card.src, pixels, card, card.enlarge);
    }
  }
}

/** Where a page's path is on disk. */
const publicFile = (path) => join(root, "public", path.slice(1));

/**
 * Writes `pixels`, which must come out at `size`, with the editor's own
 * encoder: a palette PNG where the colors allow.
 */
async function writePng(path, pixels, size) {
  if (pixels.width !== size.width || pixels.height !== size.height) {
    throw new Error(
      `${path} is ${pixels.width} × ${pixels.height}, not ${size.width} × ${size.height}`,
    );
  }
  const png = await server.ssrLoadModule("/src/lib/editor/png.ts");
  const blob = await png.encodePng(pixels);
  mkdirSync(dirname(publicFile(path)), { recursive: true });
  writeFileSync(publicFile(path), Buffer.from(await blob.arrayBuffer()));
  console.log(`→ ${path}`);
}

/** The home's stage: its picture through each look, as the look starts. */
async function renderStage() {
  const sharp = await loadSharp();
  const { STAGE_LOOKS, STAGE_PHOTO, stageLook, stageStart } =
    await server.ssrLoadModule("/src/lib/stage.ts");
  const { stageSettings } = await server.ssrLoadModule(
    "/src/lib/stage-engine.ts",
  );
  const { renderPixels } = await server.ssrLoadModule(
    "/src/lib/editor/pipeline.ts",
  );
  const photo = await decodeImage(sharp(publicFile(STAGE_PHOTO.src)));
  for (const look of STAGE_LOOKS) {
    const settings = stageSettings(look, stageStart(look));
    const { pixels } = renderPixels(photo, settings, { dither: true });
    const size = stageLook(look.id);
    await writePng(size.src, pixels, size);
  }
}

/** The bust the algorithms are compared on, through each of them. */
async function renderSpecimens() {
  const sharp = await loadSharp();
  const {
    SPECIMEN_ORIGINAL,
    SPECIMEN_SIZE,
    SPECIMEN_WORK,
    largeSpecimen,
    specimen,
    specimenSettings,
  } = await server.ssrLoadModule("/src/lib/specimens.ts");
  const { ALGORITHMS } = await server.ssrLoadModule("/src/lib/algorithms.ts");
  const { getWork, workOriginal } =
    await server.ssrLoadModule("/src/lib/works.ts");
  const { renderPixels } = await server.ssrLoadModule(
    "/src/lib/editor/pipeline.ts",
  );
  const folder = dirname(publicFile(SPECIMEN_ORIGINAL));
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  const bust = sharp(publicFile(workOriginal(getWork(SPECIMEN_WORK)).src));
  // Twice the size: it is shown smooth, on dense screens too.
  await bust
    .clone()
    .resize(SPECIMEN_SIZE.width * 2, SPECIMEN_SIZE.height * 2)
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(publicFile(SPECIMEN_ORIGINAL));
  console.log(`→ ${SPECIMEN_ORIGINAL}`);
  const source = await decodeImage(bust);
  for (const { slug } of ALGORITHMS) {
    const own = { src: specimen(slug), ...SPECIMEN_SIZE };
    const large = largeSpecimen(slug);
    for (const size of large.src === own.src ? [own] : [own, large]) {
      const settings = specimenSettings(slug, size.width);
      const { pixels } = renderPixels(source, settings, { dither: true });
      await writePng(size.src, pixels, size);
    }
  }
}

/**
 * The pages' figures (src/lib/figures.ts): each a part of a gallery work's
 * original, through the figure's own settings. The plates are the
 * separation's own masks, the vector dots the SVG export's own file.
 */
async function renderFigures() {
  const sharp = await loadSharp();
  const {
    EFFECT_FIGURES,
    OWN_FIGURES,
    GIF_FIGURE,
    PALETTE_FIGURES,
    PRINT,
    PRINT_DOTS,
    figureSettings,
    figureWork,
    paletteExample,
    printPlate,
  } = await server.ssrLoadModule("/src/lib/figures.ts");
  const { PALETTE_GUIDES } = await server.ssrLoadModule(
    "/src/lib/palette-guides.ts",
  );
  const { getWork, workOriginal } =
    await server.ssrLoadModule("/src/lib/works.ts");
  const { renderAnimation, renderPixels } = await server.ssrLoadModule(
    "/src/lib/editor/pipeline.ts",
  );
  const { decodeAnimation, encodeAnimation } = await server.ssrLoadModule(
    "/src/lib/editor/animation.ts",
  );
  const { renderSeparation } = await server.ssrLoadModule(
    "/src/lib/editor/separation.ts",
  );
  const { inkShapes, separationSvg } = await server.ssrLoadModule(
    "/src/lib/editor/export-svg.ts",
  );
  for (const folder of ["figures", "palettes"]) {
    rmSync(join(root, "public", folder), { recursive: true, force: true });
  }

  const open = (figure) =>
    decodeImage(
      sharp(publicFile(workOriginal(figureWork(figure)).src)).extract(
        figure.region,
      ),
    );
  const render = async (figure) => {
    const settings = figureSettings(figure);
    const { pixels, palette } = renderPixels(await open(figure), settings, {
      dither: true,
    });
    await writePng(figure.src, pixels, figure);
    return palette;
  };

  // The colors a figure takes from its picture, for the page that shows them.
  const palettes = {};
  const figures = { ...EFFECT_FIGURES, ...OWN_FIGURES };
  for (const [id, figure] of Object.entries(figures)) {
    const palette = await render(figure);
    if (figureSettings(figure).color.palette === "extracted") {
      palettes[id] = palette;
    }
  }
  for (const figure of Object.values(PALETTE_FIGURES)) await render(figure);
  for (const { palettes: shown, examples } of PALETTE_GUIDES) {
    for (const algorithm of examples) {
      await render(paletteExample(shown[0].id, algorithm));
    }
  }
  writeFileSync(
    join(root, "src/data/figure-palettes.json"),
    JSON.stringify(palettes, null, 2) + "\n",
  );
  console.log("→ src/data/figure-palettes.json");

  // The print, then an ink at a time, in register.
  await render(PRINT);
  const { separation } = renderSeparation(
    await open(PRINT),
    figureSettings(PRINT),
  );
  for (const { name, color, mask } of separation.inks) {
    const plate = { width: separation.width, height: separation.height };
    const data = new Uint8ClampedArray(mask.length * 4).fill(255);
    mask.forEach((inked, p) => inked && data.set(hexRgb(color), p * 4));
    await writePng(printPlate(name), { ...plate, data }, PRINT);
  }
  // A detail of it, as pixels and as the SVG export writes it.
  await render(PRINT_DOTS);
  const dots = figureSettings(PRINT_DOTS);
  const detail = renderSeparation(await open(PRINT_DOTS), dots);
  writeFileSync(
    publicFile(PRINT_DOTS.svg),
    separationSvg(
      detail.separation,
      inkShapes(detail.pixels, dots, detail.separation),
    ).join(""),
  );
  console.log(`→ ${PRINT_DOTS.svg}`);

  // One animation, ordered and diffused.
  const animation = decodeAnimation(
    readFileSync(publicFile(workOriginal(getWork(GIF_FIGURE.work)).src)),
  );
  const defaults = await loadDefaults();
  for (const [algorithm, path] of Object.entries(GIF_FIGURE.versions)) {
    const { frames } = renderAnimation(
      animation.frames,
      { ...defaults, algorithm },
      { dither: true },
    );
    writeFileSync(
      publicFile(`${path}.gif`),
      encodeAnimation(frames, animation.delays, 0),
    );
    console.log(`→ ${path}.gif`);
    await writePng(`${path}.png`, frames[0], GIF_FIGURE);
  }
}

try {
  if (process.argv.includes("--gallery")) {
    await renderGallery();
    process.exit(0);
  }
  if (process.argv.includes("--figures")) {
    await renderFigures();
    process.exit(0);
  }
  if (process.argv.includes("--stage")) {
    await renderStage();
    process.exit(0);
  }
  if (process.argv.includes("--specimens")) {
    await renderSpecimens();
    process.exit(0);
  }
  if (process.argv.includes("--not-found")) {
    await renderNotFound();
    process.exit(0);
  }

  // App icons. Sizes keep the mark on whole pixels; the 512 px icon leaves
  // the margin maskable icons need.
  const { MARK_CELLS, BRAND_COLORS } =
    await server.ssrLoadModule("/src/lib/brand.ts");
  const mark = (cell, margin) =>
    encodePng(renderMark(MARK_CELLS, BRAND_COLORS, cell, margin));
  writeFileSync(
    join(root, "src/app/icon.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="${BRAND_COLORS.surface}"/><g fill="${BRAND_COLORS.fg}">${MARK_CELLS.map(([x, y]) => `<rect x="${4 + x * 6}" y="${4 + y * 6}" width="6" height="6"/>`).join("")}</g></svg>\n`,
  );
  writeFileSync(
    join(root, "src/app/favicon.ico"),
    encodeIco([
      { size: 16, png: mark(3, 2) },
      { size: 32, png: mark(6, 4) },
      { size: 48, png: mark(9, 6) },
    ]),
  );
  writeFileSync(join(root, "src/app/apple-icon.png"), mark(36, 18));
  mkdirSync(join(root, "public/icons"), { recursive: true });
  writeFileSync(join(root, "public/icons/icon-192.png"), mark(36, 24));
  writeFileSync(join(root, "public/icons/icon-512.png"), mark(96, 64));
  console.log(
    "icons → src/app/icon.svg, favicon.ico, apple-icon.png, public/icons/",
  );
  if (process.argv.includes("--icons")) process.exit(0);

  await renderNotFound();

  const { ALGORITHMS, ALGORITHM_SWATCHES, PREVIEW_SOURCE, PREVIEW_SIZE } =
    await server.ssrLoadModule("/src/lib/algorithms.ts");
  const { renderPixels } = await server.ssrLoadModule(
    "/src/lib/editor/pipeline.ts",
  );
  const defaults = await loadDefaults();

  // The specimen and every algorithm's preview of it: 1-bit, or with the
  // palette an algorithm needs to differ (Knoll, Yliluoma).
  rmSync(join(root, "public", "specimens"), { recursive: true, force: true });
  mkdirSync(join(root, "public", "specimens"), { recursive: true });
  const source = makeSpecimen(PREVIEW_SIZE);
  writeFileSync(
    join(root, "public", PREVIEW_SOURCE.slice(1)),
    encodePng(source),
  );
  console.log(`specimen → ${PREVIEW_SOURCE}`);

  // The picker's swatches: a gray ramp, dark to light, dithered with each
  // algorithm (and its preview palette), stacked in catalog order, then the
  // ramp without dithering.
  const { width: swatchWidth, height: swatchHeight } = ALGORITHM_SWATCHES;
  const ramp = {
    width: swatchWidth,
    height: swatchHeight,
    data: new Uint8ClampedArray(swatchWidth * swatchHeight * 4),
  };
  for (let y = 0; y < swatchHeight; y++) {
    for (let x = 0; x < swatchWidth; x++) {
      const value = Math.round((255 * (x + 0.5)) / swatchWidth);
      ramp.data.set([value, value, value, 255], (y * swatchWidth + x) * 4);
    }
  }
  const swatches = {
    width: swatchWidth,
    height: swatchHeight * (ALGORITHMS.length + 1),
    data: new Uint8ClampedArray(
      swatchWidth * swatchHeight * (ALGORITHMS.length + 1) * 4,
    ),
  };
  const addSwatch = (index, settings) => {
    const { pixels } = renderPixels(ramp, settings, { dither: true });
    swatches.data.set(pixels.data, index * swatchWidth * swatchHeight * 4);
  };

  for (const [index, algorithm] of ALGORITHMS.entries()) {
    const settings = { ...defaults, algorithm: algorithm.slug };
    if (algorithm.previewPalette) {
      settings.color = {
        ...defaults.color,
        mode: "palette",
        palette: algorithm.previewPalette.id,
        match: "color",
      };
    }
    const { pixels: result } = renderPixels(source, settings, {
      dither: true,
    });
    const file = join(root, "public", algorithm.preview.slice(1));
    writeFileSync(file, encodePng(result));
    console.log(`${algorithm.slug.padEnd(32)} → ${algorithm.preview}`);
    addSwatch(index, settings);
  }
  addSwatch(ALGORITHMS.length, { ...defaults, algorithm: "none" });
  writeFileSync(
    join(root, "public", ALGORITHM_SWATCHES.src.slice(1)),
    encodePng(swatches),
  );
  console.log(`swatches → ${ALGORITHM_SWATCHES.src}`);

  // The editor's sample images.
  const { SAMPLE_IMAGE, ANIMATED_SAMPLE } = await server.ssrLoadModule(
    "/src/lib/samples.ts",
  );
  mkdirSync(join(root, "public", "samples"), { recursive: true });
  writeFileSync(
    publicFile(SAMPLE_IMAGE.src),
    encodePng(makeSampleScene(SAMPLE_IMAGE.width, SAMPLE_IMAGE.height)),
  );
  console.log(`→ ${SAMPLE_IMAGE.src}`);

  // Animated sample: the grid rolls and the sun's stripes move once per
  // loop. One 256-color palette for every frame, nearest color only
  // (dithering is the editor's job).
  const { renderAnimation } = await server.ssrLoadModule(
    "/src/lib/editor/pipeline.ts",
  );
  const { encodeAnimation } = await server.ssrLoadModule(
    "/src/lib/editor/animation.ts",
  );
  const animationFrames = makeSampleAnimation(
    ANIMATED_SAMPLE.width,
    ANIMATED_SAMPLE.height,
    ANIMATED_SAMPLE.frames,
  );
  const quantized = renderAnimation(
    animationFrames,
    {
      ...defaults,
      algorithm: "none",
      color: {
        ...defaults.color,
        mode: "palette",
        palette: "extracted",
        match: "color",
        extractCount: 256,
      },
    },
    { dither: true },
  );
  const animatedFile = join(root, "public", ANIMATED_SAMPLE.src.slice(1));
  writeFileSync(
    animatedFile,
    encodeAnimation(
      quantized.frames,
      animationFrames.map(() => ANIMATED_SAMPLE.delay),
      0,
    ),
  );
  console.log(`→ ${ANIMATED_SAMPLE.src}`);

  await renderStage();
  await renderSpecimens();
  await renderFigures();
  await renderGallery();
} finally {
  await server.close();
}
