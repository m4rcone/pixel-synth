# PixelSynth

[![CI](https://github.com/m4rcone/pixel-synth/actions/workflows/ci.yml/badge.svg)](https://github.com/m4rcone/pixel-synth/actions/workflows/ci.yml)

A free dithering editor that runs in the browser. Turn a photo or a GIF into halftone dots, riso inks, engraved lines, ASCII characters or pixel art: pick one of 25 dithering algorithms, dither to a classic palette like Game Boy, NES or PICO-8, separate it into CMYK inks, tune the look, share it as a link and export a crisp PNG, an animated GIF, an SVG or one file per ink for the press. No uploads, no accounts, no watermark.

**Live:** https://pixelsynth.art

<p align="center">
  <a href="https://pixelsynth.art/gallery/free-flight"><img src="public/gallery/free-flight-card.png" width="286" height="288" alt="An astronaut adrift over a planet, in large halftone dots of orange and navy"></a>
  <a href="https://pixelsynth.art/gallery/gazanias"><img src="public/gallery/gazanias-card.png" width="230" height="288" alt="Orange gazania flowers scattered over dark leaves, dithered with Atkinson in four colors"></a>
  <a href="https://pixelsynth.art/gallery/ameyoko"><img src="public/gallery/ameyoko-card.png" width="230" height="288" alt="The neon arch of Ameyoko market in Tokyo, at night, in the PICO-8 palette"></a>
</p>

## Features

### Dithering

- **25 algorithms**: error diffusion (Floyd–Steinberg, Stucki, Atkinson…), ordered (Bayer, clustered dot, blue noise), noise-based (random, void-and-cluster), halftone screens (round, ellipse, square, diamond or cross dots, lines or a cross-hatch, at any size and angle; lines can be lifted by the light or waved) and ASCII art (a character per cell from a built-in pixel font, picked by tone, from your own characters or a text, or by the edge that crosses the cell).
- **Try before you pick**: on a still image, every algorithm, palette and character set shows as you go down its list.
- **Error diffusion strength**: pass on less of each pixel's rounding error for flatter areas with fewer stray dots.
- **1-bit dot colors**: tint the dots by brightness band (shadows, midtones, highlights) on a background of any color, or a transparent one to lay the dither over other artwork.
- **Filters**: levels (black point, gamma, white point), contrast, brightness, saturation, sharpen, noise, blur, edges (the image's contours drawn over it before the dither) and a negative.

### Color

- **Palettes**: 16 classic palettes (Game Boy, PICO-8, NES, CGA, EGA, ZX Spectrum, C64, MSX, Apple II, sepia, cyanotype, riso…), a palette extracted from your image (2 to 64 colors) or your own colors, matched by color or by brightness.
- **Palette import**: paste hex codes or open a palette file (Lospec's HEX, GPL, PAL or Paint.NET TXT).
- **CMYK**: each ink dithered on its own and overprinted on white, like a four-color press; halftone screens take the classic angles and form rosettes.
- **RGB**: red, green and blue lights, each dithered on its own and added on black.
- **Looks**: Pixel art (about 128 × 96 pixels' worth of detail, in PICO-8, with a 2×2 Bayer pattern), Game Boy and Newsprint in one click, and up to two of your own.

### Print

- **Plates**: a ZIP with one file per ink (the four process inks, each color of a palette, each dot color of a 1-bit look) and the image they print, all in register; black for film positives and riso masters, or each in its ink's color; PNGs or SVGs.
- **SVG**: a layer per ink, sharp at any size. A halftone in one dot color, CMYK or RGB comes out as smooth outlines of its dots or lines; any other look as the outline of its pixels.
- **Print size**: a printed width in millimeters, centimeters or inches. The editor shows the size of one pixel and a halftone's ruling in LPI, suggests the enlargement that reaches 300 DPI, warns about marks under 0.5 mm, and PNGs, plates and SVGs are saved at that size.
- **Misregistration**: each ink up to 8 px off its place, the way plates land on a risograph.
- **Knock out a color**: leave a shirt's color out of the print; where it fades into the others the cut thins out into dots, with no soft edges.
- **Seamless tile**: a result that repeats side by side without a seam, as it is or mirrored.

### Input and output

- **Any image**: drop, paste or pick a PNG, JPEG, WebP, GIF, AVIF or BMP, or start from the built-in samples.
- **Crop and rotate**: a rectangle with fixed proportions or free, quarter turns and flips, always of the original image, so a crop can be changed or taken back.
- **Animated GIF**: up to 300 frames, played or stepped frame by frame, dithered with one shared palette and saved with the original timing.
- **Crisp export**: PNG or GIF at ×1, ×2, ×4 or ×8, enlarged nearest-neighbor. Dithered images are saved as indexed PNGs, several times smaller than a browser's RGBA PNG with identical pixels.
- **ASCII as text**: copy the characters or save them as a text file.
- **Share settings**: a link that reopens the editor with the same look. It carries the settings only, never your image.
- **Live before/after**: pan, zoom, pinch and compare with a split view or a toggle.

### Private, fast and accessible

- **100% client-side**: every pixel is computed on your device; nothing is uploaded. Visits are counted without cookies. Only if you accept, Google Analytics also counts which tools are used (a file saved, a look applied), never the image.
- **Fast**: a 4-megapixel image dithers in roughly 0.1–0.35 s on a recent laptop.
- **Accessible**: works on desktop and mobile, fully keyboard-operable, respects reduced motion, every kind of page tested with axe.

## Pages and links

| Route                | What it is                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------ |
| `/`                  | The home: one picture drawn five ways, with the editor's own controls to try on it         |
| `/editor`            | The editor                                                                                 |
| `/effects`           | The effects: halftone, risograph, CMYK, 1-bit, pixel art, ASCII art, engraving, GIF        |
| `/effects/<slug>`    | One effect: how to make it, settings to start from, which file to save                     |
| `/algorithms`        | The 25 algorithms on one portrait, by family (`#algorithm-<slug>` anchors)                 |
| `/algorithms/<slug>` | One guide per algorithm: its kernel or threshold matrix, where it does well                |
| `/palettes`          | The palettes (`#palette-<id>` anchors)                                                     |
| `/palettes/<slug>`   | Guides to the best-known palettes, with hex codes to copy or download                      |
| `/gallery`           | 43 pictures made with the editor                                                           |
| `/gallery/<slug>`    | One of them: the original, the result, its settings and a link that opens it in the editor |
| `/privacy`           | What the site counts and what it keeps in your browser                                     |

The editor accepts deep links, which can be combined:

- `/editor?algorithm=<slug>` preselects an algorithm (e.g. `?algorithm=atkinson`)
- `/editor?palette=<id>` switches to palette mode with that palette (e.g. `?palette=gameboy`)
- `/editor?preset=pixel-art` applies the pixel art preset to the open image, or to the next one; `?preset=<id>` a curated look (e.g. `?preset=game-boy`)
- `/editor?work=<slug>` opens a gallery work with its recipe (e.g. `?work=watermelon`)
- `/editor?sample=1` opens the editor on the sample image; `?sample=animated` on the animated sample
- `/editor?s=<code>` reopens the editor with shared settings (Share, in the top bar, copies one)

Every page has its own metadata, Open Graph image and structured data; `/sitemap.xml` lists all of them.

### In Portuguese

The home, the editor, the effects and the privacy page are also in Brazilian Portuguese, under `/pt-br`: `/pt-br/editor`, `/pt-br/efeitos`, `/pt-br/efeitos/reticula`, `/pt-br/privacidade`. The editor's deep links work there too (`/pt-br/editor?algorithm=atkinson`). The algorithms, the palettes and the gallery are only in English for now, and the links to them say so.

Nobody is sent to a language: each page links to itself in the other one, and names it for search engines (`hreflang`). Changing language loads the page again, which closes the image open in the editor, so the editor asks first when it isn't saved.

## How it works

An image is decoded in the browser, at most 2000 px a side, and handed to a Web Worker, which runs the pipeline on plain RGBA buffers:

1. **Downscale** to the processing size by area averaging (alpha-aware, so cutouts keep clean edges).
2. **Filters**: levels, sharpen, contrast, brightness, saturation, noise, blur, edges; then the negative and the color knockout.
3. **Dither**: 1-bit with tone mapping, to a palette, per CMYK ink or per RGB light.

The result stays at the processing resolution; the viewport and the export enlarge it nearest-neighbor, so every pixel remains a sharp block. The pipeline has no dependencies (typed arrays only) and lives in [`src/lib/editor/`](src/lib/editor/); the GIF and indexed-PNG encoders and the SVG and ZIP writers are written from scratch there too.

## Feedback

- **Found a bug?** [Open a bug report](https://github.com/m4rcone/pixel-synth/issues/new?template=bug.yml). From the editor, "Report a bug" in the help menu fills in your settings and browser for you (never your image).
- **Have an idea?** [Suggest a feature](https://github.com/m4rcone/pixel-synth/discussions/new?category=ideas) in Discussions, or vote for an existing one.

## Tech stack

- **Next.js** (App Router, all routes statically prerendered) · **React** · **TypeScript**
- **Tailwind CSS** · **shadcn/ui** (Radix UI) · lucide icons
- A dependency-free image pipeline (typed arrays + Web Worker) and a Canvas 2D viewport
- **Vitest** (engine and pure logic) · **Playwright + axe** (end-to-end and accessibility)
- Deployed on **Vercel**

## Getting started

Requires **Node 24** (see `.nvmrc`).

```bash
git clone https://github.com/m4rcone/pixel-synth.git
cd pixel-synth
npm install
npm run dev
```

Then open http://localhost:3000.

### Scripts

| Script                               | What it does                                                                                                                         |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run dev`                        | Start the dev server                                                                                                                 |
| `npm run build` / `npm start`        | Production build / run it                                                                                                            |
| `npm run lint:eslint`                | Lint, including accessibility rules (jsx-a11y)                                                                                       |
| `npm run lint:prettier`              | Format everything with Prettier                                                                                                      |
| `npm run format:check`               | Check formatting without writing                                                                                                     |
| `npm run typecheck`                  | Type-check with `tsc`                                                                                                                |
| `npm test`                           | Unit and end-to-end tests                                                                                                            |
| `npm run test:unit`                  | Engine and logic tests (Vitest)                                                                                                      |
| `npm run test:e2e`                   | End-to-end, accessibility and SEO tests (Playwright). Starts a dev server on `PORT` (3000), or set `BASE_URL` to reuse a running one |
| `npm run test:a11y`                  | Only the accessibility tests                                                                                                         |
| `npm run perf:bundles`               | Per-route JavaScript size table (after `npm run build`)                                                                              |
| `node scripts/generate-previews.mjs` | Regenerate every derived image (gallery, figures, home, specimens, 404, icons) with the current engine                               |
| `node scripts/editor-shot.mjs`       | Photograph the editor for the home in each language, or in the one given (`en`, `pt-br`), from a running site (`BASE_URL`)           |

## Deployments

Vercel builds every pushed branch as a preview, and `main` as the live site. A preview, or a staging domain pointed at a branch of the same Vercel project, is the same site with two differences:

- It asks search engines to leave it out (`X-Robots-Tag: noindex`, in `next.config.ts`).
- It has no Google Analytics and no cookie banner (`src/lib/analytics.ts`). To see the banner, build with `VERCEL_ENV=production npm run build`, then `npm start`; accepting it there counts your visit.

Keep staging in the same Vercel project. In one of its own the branch would be the production, indexed and counted like the live site.

## Contributing

Bug reports and ideas are welcome through the links above. For code changes:

- Run the whole gate before opening a pull request: `lint:eslint`, `format:check`, `typecheck`, `test:unit`, `build`, `perf:bundles -- --check` and `test:e2e`. CI runs the same steps on every pull request and on `main`, not on a pushed branch alone.
- The texts of the pages in both languages are in `src/i18n/`: change them in both. One that is missing in Portuguese fails the type check.
- After changing the engine or a palette, run `node scripts/generate-previews.mjs` and commit the regenerated images; never edit them by hand.
- After replacing a picture in `public/` by hand, run `node scripts/picture-versions.mjs`: it renews the version in the pictures' addresses, so browsers that saw the old one ask for the new.
- Keep it light: ask before adding a runtime dependency, and prefer platform APIs (Canvas 2D, Workers).
- Every route must pass axe; interactive canvases need keyboard equivalents.
- Commits follow the conventional style (`feat:`, `fix:`, `refactor:`, `perf:`, `chore:`).

## Credits

- Fonts: [Geist](https://github.com/vercel/geist-font), Geist Mono and Geist Pixel by Vercel, under the SIL Open Font License.
- Pictures: scenes made for PixelSynth, many with CC0 models from [Poly Haven](https://polyhaven.com), and photographs and artworks in the public domain or under CC0. Each page of the gallery credits its own and links to the original.
- Palette colors follow the best-known reference for each: Lospec (Game Boy), Wikipedia's lists of hardware palettes (Game Boy Pocket, NES, Apple II, MSX), Philip "Pepto" Timmermann (Commodore 64), stencil.wiki (riso inks), the PICO-8 manual and IBM's CGA and EGA documentation. Imported palettes read Lospec's formats.
- The dithering algorithms are credited to their authors on each algorithm page.

## License

The code is under the [MIT License](LICENSE). The fonts in `src/assets/fonts/` keep their own, the SIL Open Font License, and the pictures come from the sources credited above.
