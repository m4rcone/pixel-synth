// Regenerates every derived image with the real pipeline, so the site always
// shows what the editor produces:
//   public/specimens/      the algorithm specimen (a CRT terminal on a table,
//                          scripts/specimen-scene.mjs), every algorithm's
//                          preview of it and the picker's swatches (a gray
//                          ramp per algorithm, in one sprite)
//   public/samples/        sample image (a synthwave sunset, scripts/sample-scene.mjs)
//                          and its animated version (GIF)
//   public/palettes/       palette previews of the sample, pixel art preset
//   public/looks/          the sample in each of the editor's curated looks
//   public/landing/        the sample and the landing instrument's work
//                          through every algorithm × palette pair, the
//                          instrument's work in CMYK and RGB, the hero
//                          photo (public/hero/, an input) in five looks and
//                          the print chapter's figures
//                          (src/lib/home-figures.ts): parts of gallery
//                          works as plates, vector dots, a knockout, a
//                          misregistered print and a tile, and the dot
//                          shapes over a ramp
//   src/data/sample-extracted-palette.json  colors of the "From image" preview
//   src/app/icon.svg, favicon.ico, apple-icon.png and public/icons/
//                          the app icons, from the mark in src/lib/brand.ts
//   public/no-signal.png   the 404 page's static
//   public/gallery/        the gallery's works (src/lib/works.ts) dithered
//                          with their recipes, the cards' pictures, and the
//                          animations' GIFs and first frames; and the drawn
//                          work's original (scripts/overworld-scene.mjs)
//   src/data/work-palettes.json  the colors works take from themselves
//
//   node scripts/generate-previews.mjs           everything
//   node scripts/generate-previews.mjs --icons   the app icons only
//   node scripts/generate-previews.mjs --thumbnails   the editor's thumbnails only
//   node scripts/generate-previews.mjs --no-signal    the 404 page's static only
//   node scripts/generate-previews.mjs --gallery      the gallery only
//   node scripts/generate-previews.mjs --figures      the print chapter's figures only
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
 * The editor's thumbnails: the Looks strip, the sample in each curated look
 * as the preset would apply it from the defaults, at the thumbnail's size
 * (or the look's own resolution, where that is smaller), twice the size
 * shown.
 */
async function renderEditorThumbnails(sample) {
  const { LOOK_THUMB_SIZE, SAMPLE_IMAGE, lookThumbnail } =
    await server.ssrLoadModule("/src/lib/samples.ts");
  const { PRESETS, presetSettings } = await server.ssrLoadModule(
    "/src/lib/editor/presets.ts",
  );
  const { DEFAULT_SETTINGS } = await server.ssrLoadModule(
    "/src/lib/editor/settings.ts",
  );
  const { renderPixels } = await server.ssrLoadModule(
    "/src/lib/editor/pipeline.ts",
  );
  const scene =
    sample ?? makeSampleScene(SAMPLE_IMAGE.width, SAMPLE_IMAGE.height);
  const size = { width: SAMPLE_IMAGE.width, height: SAMPLE_IMAGE.height };
  const thumbScale = LOOK_THUMB_SIZE.width / SAMPLE_IMAGE.width;
  rmSync(join(root, "public", "looks"), { recursive: true, force: true });
  mkdirSync(join(root, "public", "looks"), { recursive: true });
  for (const preset of PRESETS) {
    const look = presetSettings(preset, DEFAULT_SETTINGS, size);
    const settings = { ...look, scale: Math.min(look.scale, thumbScale) };
    const { pixels } = renderPixels(scene, settings, { dither: true });
    const path = lookThumbnail(preset.id);
    writeFileSync(join(root, "public", path.slice(1)), encodePng(pixels));
    console.log(`→ ${path}`);
  }
}

/**
 * The 404 page's static: a dim gray field crossed by a brighter rolling bar,
 * each row a little off, through the Random dither. Seeded, so it comes out
 * the same every time.
 */
async function renderNoSignal() {
  const { NO_SIGNAL } = await server.ssrLoadModule("/src/lib/samples.ts");
  const { renderPixels } = await server.ssrLoadModule(
    "/src/lib/editor/pipeline.ts",
  );
  const { DEFAULT_SETTINGS } = await server.ssrLoadModule(
    "/src/lib/editor/settings.ts",
  );
  const { width, height } = NO_SIGNAL;
  const field = {
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4),
  };
  // mulberry32: each row's offset.
  let state = 404;
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const smooth = (from, to, t) => {
    const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
    return x * x * (3 - 2 * x);
  };
  for (let y = 0; y < height; y++) {
    const t = (y + 0.5) / height;
    const bar = smooth(0.5, 0.56, t) * (1 - smooth(0.63, 0.69, t));
    const level = 0.46 + 0.4 * bar + (random() - 0.5) * 0.1;
    const value = Math.round(255 * Math.min(1, Math.max(0, level)));
    for (let x = 0; x < width; x++) {
      field.data.set([value, value, value, 255], (y * width + x) * 4);
    }
  }
  const { pixels } = renderPixels(
    field,
    { ...DEFAULT_SETTINGS, algorithm: "random-dither" },
    { dither: true },
  );
  writeFileSync(
    join(root, "public", NO_SIGNAL.src.slice(1)),
    encodePng(pixels),
  );
  console.log(`→ ${NO_SIGNAL.src}`);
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

  // The colors a work takes from itself, for pages that show them.
  const palettes = {};
  for (const work of WORKS) {
    const original = workOriginal(work);
    const settings = workSettings(work);
    const result = workResult(work);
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
      const { frames, palette } = renderAnimation(animation.frames, settings, {
        dither: true,
      });
      if (settings.color.palette === "extracted") palettes[work.slug] = palette;
      writeFileSync(
        file(result.src),
        encodeAnimation(frames, animation.delays, 0),
      );
      console.log(`→ ${result.src}`);
      dithered = frames[0];
      await write(result.still, dithered, result);
      await write(original.still, source, original);
    } else {
      source = await decode(file(original.src));
      sameSize(original.src, source, original);
      const rendered = renderPixels(source, settings, { dither: true });
      if (settings.color.palette === "extracted") {
        palettes[work.slug] = rendered.palette;
      }
      dithered = rendered.pixels;
      await write(result.src, dithered, result);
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
  writeFileSync(
    join(root, "src/data/work-palettes.json"),
    JSON.stringify(palettes, null, 2) + "\n",
  );
  console.log("→ src/data/work-palettes.json");
}

/**
 * The landing's print figures (src/lib/home-figures.ts): each a part of a
 * gallery work's original, through the figure's own settings. The plates
 * are the separation's own masks, the vector dots the SVG export's own
 * file.
 */
async function renderFigures() {
  const sharp = await loadSharp();
  const {
    HOME_FIGURES,
    DOTS_FIGURE,
    PLATES_FIGURE,
    PLATES_SHEET,
    SHAPES_FIGURE,
    figureSettings,
  } = await server.ssrLoadModule("/src/lib/home-figures.ts");
  const { WORKS, workOriginal } =
    await server.ssrLoadModule("/src/lib/works.ts");
  const { renderPixels } = await server.ssrLoadModule(
    "/src/lib/editor/pipeline.ts",
  );
  const { renderSeparation } = await server.ssrLoadModule(
    "/src/lib/editor/separation.ts",
  );
  const { inkShapes, separationSvg } = await server.ssrLoadModule(
    "/src/lib/editor/export-svg.ts",
  );
  const { DEFAULT_SETTINGS } = await server.ssrLoadModule(
    "/src/lib/editor/settings.ts",
  );
  const png = await server.ssrLoadModule("/src/lib/editor/png.ts");

  const file = (path) => join(root, "public", path.slice(1));
  /** Writes `pixels`, which must come out at `size`, with the editor's encoder. */
  const write = async (path, pixels, size) => {
    if (pixels.width !== size.width || pixels.height !== size.height) {
      throw new Error(
        `${path} is ${pixels.width} × ${pixels.height}, not ${size.width} × ${size.height}`,
      );
    }
    const blob = await png.encodePng(pixels);
    mkdirSync(dirname(file(path)), { recursive: true });
    writeFileSync(file(path), Buffer.from(await blob.arrayBuffer()));
    console.log(`→ ${path}`);
  };
  /** The part of its work's original a figure shows. */
  const part = (figure) => {
    const work = WORKS.find(({ slug }) => slug === figure.work);
    return decodeImage(
      sharp(file(workOriginal(work).src)).extract(figure.region),
    );
  };

  for (const figure of HOME_FIGURES) {
    const source = await part(figure);
    const settings = figureSettings(figure);
    if (figure === PLATES_FIGURE) {
      // Each plate in its ink on white, side by side.
      const { separation } = renderSeparation(source, settings);
      const { width, height, inks } = separation;
      const { columns, rows } = PLATES_SHEET;
      if (inks.length !== columns * rows) {
        throw new Error(`${figure.src} has ${inks.length} plates`);
      }
      const sheet = {
        width: width * columns,
        height: height * rows,
        data: new Uint8ClampedArray(width * columns * height * rows * 4).fill(
          255,
        ),
      };
      inks.forEach((ink, n) => {
        const rgba = [...hexRgb(ink.color), 255];
        const left = (n % columns) * width;
        const top = Math.floor(n / columns) * height;
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            if (!ink.mask[y * width + x]) continue;
            sheet.data.set(rgba, ((top + y) * sheet.width + left + x) * 4);
          }
        }
      });
      await write(figure.src, sheet, {
        width: figure.width * columns,
        height: figure.height * rows,
      });
      continue;
    }
    await write(
      figure.src,
      renderPixels(source, settings, { dither: true }).pixels,
      figure,
    );
    if (figure === DOTS_FIGURE) {
      // The same detail as the SVG export writes it.
      const { separation, pixels } = renderSeparation(source, settings);
      const shapes = inkShapes(pixels, settings, separation);
      writeFileSync(
        file(figure.svg),
        separationSvg(separation, shapes).join(""),
      );
      console.log(`→ ${figure.svg}`);
    }
  }

  // The dot shapes: one ramp, light at the top, through each of them.
  const { shapes, ramp, screen, ink, paper } = SHAPES_FIGURE;
  const column = SHAPES_FIGURE.width / shapes.length;
  const tones = {
    width: column,
    height: SHAPES_FIGURE.height,
    data: new Uint8ClampedArray(column * SHAPES_FIGURE.height * 4),
  };
  for (let y = 0; y < tones.height; y++) {
    const value = Math.round(
      ramp.from + ((ramp.to - ramp.from) * y) / (tones.height - 1),
    );
    for (let x = 0; x < column; x++) {
      tones.data.set([value, value, value, 255], (y * column + x) * 4);
    }
  }
  const sheet = {
    width: SHAPES_FIGURE.width,
    height: SHAPES_FIGURE.height,
    data: new Uint8ClampedArray(SHAPES_FIGURE.width * SHAPES_FIGURE.height * 4),
  };
  shapes.forEach(({ id }, n) => {
    const { pixels } = renderPixels(
      tones,
      {
        ...DEFAULT_SETTINGS,
        algorithm: "halftone",
        screen: { ...DEFAULT_SETTINGS.screen, ...screen, shape: id },
        // Ink on paper: the dots mark the dark tones.
        background: paper,
        tones: {
          ...DEFAULT_SETTINGS.tones,
          highlights: { ...DEFAULT_SETTINGS.tones.highlights, color: ink },
        },
      },
      { dither: true },
    );
    for (let y = 0; y < pixels.height; y++) {
      sheet.data.set(
        pixels.data.subarray(y * column * 4, (y + 1) * column * 4),
        (y * sheet.width + n * column) * 4,
      );
    }
  });
  await write(SHAPES_FIGURE.src, sheet, SHAPES_FIGURE);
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
  if (process.argv.includes("--no-signal")) {
    await renderNoSignal();
    process.exit(0);
  }
  if (process.argv.includes("--thumbnails")) {
    await renderEditorThumbnails();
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

  await renderNoSignal();

  const { ALGORITHMS, ALGORITHM_SWATCHES, PREVIEW_SOURCE, PREVIEW_SIZE } =
    await server.ssrLoadModule("/src/lib/algorithms.ts");
  const { renderPixels } = await server.ssrLoadModule(
    "/src/lib/editor/pipeline.ts",
  );
  const { DEFAULT_SETTINGS } = await server.ssrLoadModule(
    "/src/lib/editor/settings.ts",
  );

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
    const settings = { ...DEFAULT_SETTINGS, algorithm: algorithm.slug };
    if (algorithm.previewPalette) {
      settings.color = {
        ...DEFAULT_SETTINGS.color,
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
  addSwatch(ALGORITHMS.length, { ...DEFAULT_SETTINGS, algorithm: "none" });
  writeFileSync(
    join(root, "public", ALGORITHM_SWATCHES.src.slice(1)),
    encodePng(swatches),
  );
  console.log(`swatches → ${ALGORITHM_SWATCHES.src}`);

  // Sample image and palette previews.
  const {
    SAMPLE_IMAGE,
    PALETTE_PREVIEW_SIZE,
    PIXEL_ART_PREVIEW,
    PALETTE_PREVIEW_ALGORITHM,
    EXTRACTED_PREVIEW_COLORS,
    palettePreview,
  } = await server.ssrLoadModule("/src/lib/samples.ts");
  const { PALETTE_PRESETS } = await server.ssrLoadModule(
    "/src/lib/palettes.ts",
  );

  const sample = makeSampleScene(SAMPLE_IMAGE.width, SAMPLE_IMAGE.height);
  const write = (path, pixels) => {
    const file = join(root, "public", path.slice(1));
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, encodePng(pixels));
    console.log(`→ ${path}`);
  };
  write(SAMPLE_IMAGE.src, sample);
  await renderEditorThumbnails(sample);

  // Animated sample: the grid rolls and the sun's stripes move once per
  // loop. One 256-color palette for every frame, nearest color only
  // (dithering is the editor's job).
  const { ANIMATED_SAMPLE } = await server.ssrLoadModule("/src/lib/samples.ts");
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
      ...DEFAULT_SETTINGS,
      algorithm: "none",
      color: {
        ...DEFAULT_SETTINGS.color,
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

  const previewScale = PALETTE_PREVIEW_SIZE.width / SAMPLE_IMAGE.width;
  const renderPalette = (
    color,
    algorithm = PALETTE_PREVIEW_ALGORITHM,
    scale = previewScale,
  ) =>
    renderPixels(
      sample,
      {
        ...DEFAULT_SETTINGS,
        algorithm,
        scale,
        color: { ...DEFAULT_SETTINGS.color, mode: "palette", ...color },
      },
      { dither: true },
    );

  for (const preset of PALETTE_PRESETS) {
    write(
      palettePreview(preset.id),
      renderPalette({ palette: preset.id, match: preset.match }).pixels,
    );
  }

  const extracted = renderPalette({
    palette: "extracted",
    match: "color",
    extractCount: EXTRACTED_PREVIEW_COLORS,
  });
  write(palettePreview("extracted"), extracted.pixels);
  writeFileSync(
    join(root, "src/data/sample-extracted-palette.json"),
    JSON.stringify(extracted.palette, null, 2) + "\n",
  );

  const { PIXEL_ART_PRESET } = await server.ssrLoadModule(
    "/src/lib/editor/pixel-art.ts",
  );
  write(
    PIXEL_ART_PREVIEW.src,
    renderPalette(
      { palette: PIXEL_ART_PRESET.palette, match: PIXEL_ART_PRESET.match },
      PIXEL_ART_PRESET.algorithm,
      PIXEL_ART_PREVIEW.scale,
    ).pixels,
  );
  // Every algorithm × palette pair of a picture at VARIANT_SIZE: the
  // sample's, for the palette pages, with its undithered original; and the
  // landing instrument's, from a gallery work cropped to 3:2, with the crop.
  const {
    VARIANT_ALGORITHMS,
    VARIANT_PALETTES,
    VARIANT_SIZE,
    SAMPLE_ORIGINAL,
    sampleVariant,
    INSTRUMENT_WORK,
    INSTRUMENT_ORIGINAL,
    instrumentVariant,
    PROCESS_MODES,
    instrumentProcess,
    HERO_PHOTO,
    HERO_SIZE,
    HERO_LOOKS,
    heroLook,
  } = await server.ssrLoadModule("/src/lib/samples.ts");
  // The look of a variant, shared with the instrument's live tuning.
  const { variantSettings } = await server.ssrLoadModule(
    "/src/lib/instrument-engine.ts",
  );
  const pairs = VARIANT_ALGORITHMS.flatMap((algorithm) =>
    VARIANT_PALETTES.map((palette) => [algorithm, palette]),
  );
  rmSync(join(root, "public", "landing"), { recursive: true, force: true });
  write(
    SAMPLE_ORIGINAL.src,
    makeSampleScene(SAMPLE_ORIGINAL.width, SAMPLE_ORIGINAL.height, {
      samples: 3,
    }),
  );
  for (const [algorithm, palette] of pairs) {
    const scale = VARIANT_SIZE.width / SAMPLE_IMAGE.width;
    write(
      sampleVariant(algorithm, palette),
      renderPixels(sample, variantSettings(algorithm, palette, scale), {
        dither: true,
      }).pixels,
    );
  }

  // The landing's pictures through the editor's own encoder: a palette PNG
  // where the colors allow, a fraction of the size.
  const png = await server.ssrLoadModule("/src/lib/editor/png.ts");
  const publicFile = (path) => join(root, "public", path.slice(1));
  const writeIndexed = async (path, pixels, size) => {
    if (pixels.width !== size.width || pixels.height !== size.height) {
      throw new Error(
        `${path} is ${pixels.width} × ${pixels.height}, not ${size.width} × ${size.height}`,
      );
    }
    const blob = await png.encodePng(pixels);
    mkdirSync(dirname(publicFile(path)), { recursive: true });
    writeFileSync(publicFile(path), Buffer.from(await blob.arrayBuffer()));
    console.log(`→ ${path}`);
  };
  const sharp = await loadSharp();
  const { WORKS, workOriginal } =
    await server.ssrLoadModule("/src/lib/works.ts");
  const instrumentWork = WORKS.find((work) => work.slug === INSTRUMENT_WORK);
  const crop = sharp(publicFile(workOriginal(instrumentWork).src)).resize(
    INSTRUMENT_ORIGINAL.width,
    INSTRUMENT_ORIGINAL.height,
    { fit: "cover" },
  );
  writeFileSync(
    publicFile(INSTRUMENT_ORIGINAL.src),
    await crop.clone().jpeg({ quality: 90, mozjpeg: true }).toBuffer(),
  );
  console.log(`→ ${INSTRUMENT_ORIGINAL.src}`);
  const instrument = await decodeImage(crop);
  for (const [algorithm, palette] of pairs) {
    const scale = VARIANT_SIZE.width / INSTRUMENT_ORIGINAL.width;
    await writeIndexed(
      instrumentVariant(algorithm, palette),
      renderPixels(instrument, variantSettings(algorithm, palette, scale), {
        dither: true,
      }).pixels,
      VARIANT_SIZE,
    );
  }
  // The same picture in the color modes that take no palette.
  for (const mode of PROCESS_MODES) {
    const settings = variantSettings(
      VARIANT_ALGORITHMS[0],
      null,
      VARIANT_SIZE.width / INSTRUMENT_ORIGINAL.width,
    );
    await writeIndexed(
      instrumentProcess(mode),
      renderPixels(
        instrument,
        { ...settings, color: { ...settings.color, mode } },
        { dither: true },
      ).pixels,
      VARIANT_SIZE,
    );
  }

  // The hero photo in its looks, each from the defaults like the editor's
  // Looks grid, processed from the photo at HERO_SIZE times its scale.
  const { PRESETS, presetSettings } = await server.ssrLoadModule(
    "/src/lib/editor/presets.ts",
  );
  const hero = await decodeImage(
    sharp(publicFile(HERO_PHOTO.src)).resize(
      HERO_SIZE.width,
      HERO_SIZE.height,
      { fit: "cover" },
    ),
  );
  for (const { id, scale } of HERO_LOOKS) {
    const look = PRESETS.find((preset) => preset.id === id);
    await writeIndexed(
      heroLook(id),
      renderPixels(
        hero,
        { ...presetSettings(look, DEFAULT_SETTINGS, null), scale },
        { dither: true },
      ).pixels,
      {
        width: Math.round(HERO_SIZE.width * scale),
        height: Math.round(HERO_SIZE.height * scale),
      },
    );
  }

  await renderFigures();
  await renderGallery();
} finally {
  await server.close();
}
