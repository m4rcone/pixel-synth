# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this is

**PixelSynth** (https://pixelsynth.art) — a browser-only image dithering editor. Users upload an image, pick one of 22 dithering algorithms, tune filters and tone mapping, and export a PNG. Every pixel is processed on the client; nothing is uploaded. Deployed on Vercel, all routes statically prerendered.

## Commands

```bash
npm run test:e2e       # all playwright tests: editor flows + axe in Chromium, plus tests/smoke.spec.ts in WebKit and on an iPhone (starts a dev server on PORT, 3000 by default; BASE_URL=http://localhost:3000 reuses a running one)
npm run perf:bundles   # per-route and worker JS size table, run after `npm run build`; `-- --check` fails past scripts/bundle-budget.json
node scripts/generate-previews.mjs  # regenerate every derived image after engine or palette changes
```

Use the `/verify` command to run the whole gate before committing.

## Layout

- `src/app/` — routes. `/` is the landing page; `(studio)/` groups `/editor`, `/algorithms`, `/algorithms/[slug]`, `/palettes` and `/palettes/[slug]`, which share the studio sidebar and editor providers (state survives navigation between them). `/editor?algorithm=<slug>` and `?palette=<id>` preselect settings; `?preset=pixel-art` applies the pixel art preset to the loaded image or the next one (the site links to it as `PIXEL_ART_LINK`). `?sample=1` loads the sample image when the editor is empty (combines with the others); `?sample=animated` loads the animated sample GIF. `?s=<code>` applies shared settings (`src/lib/editor/share.ts`: versioned base64url JSON of what differs from the defaults, validated and clamped on read; bump its version on breaking changes to the settings shape). The preset lives in `src/lib/editor/pixel-art.ts` (fixed pixel count, not fixed width) and is applied only through `usePixelArtPreset()`. Each route has an `opengraph-image.tsx` built on `src/lib/og-image.tsx`; use `pageMetadata()` from `src/lib/site.ts` for page metadata.
- `src/lib/algorithms.ts` — single source of truth for the algorithm catalog (slug = id = public anchor). Never hardcode algorithm lists elsewhere; never change an existing slug.
- `src/lib/samples.ts` — paths of generated assets: the sample image (a procedural synthwave sunset, lit in HDR with bloom, from `scripts/sample-scene.mjs`), the animated sample GIF, palette previews, pixel art preview, the landing hero variants (`heroVariant()`: every `HERO_ALGORITHMS` × `HERO_PALETTES` pair at `HERO_SIZE`, 480×320, shown 1:1, plus the undithered original) and the dithered animated sample. The algorithm specimen (a CRT terminal on a table, `scripts/specimen-scene.mjs`) and its previews live in `src/lib/algorithms.ts` (`PREVIEW_SOURCE`, `PREVIEW_SIZE`, 400 px so halftone screens still read): 1-bit, except for the methods that only differ with a palette (Knoll, Yliluoma), drawn with their `previewPalette`; say which with `previewAlt()` and `previewLook()`. Never edit those files by hand; rerun `node scripts/generate-previews.mjs` (unit tests check they exist).
- `src/lib/editor/` — the image pipeline: pure functions over RGBA buffers (`pipeline.ts`: downscale → filters → mono dither + tone map, `palette-dither.ts`, or `cmyk.ts`: each process ink dithered separately, screens at the classic angles, overprinted on white). It runs in a Web Worker: `render-core.ts` holds the worker's side (source frames it owns by id, a stage cache of resized and filtered images, previews, PNG and GIF exports from the rendered pixels), `render.worker.ts` only hosts it, and `render-client.ts` talks to it (and runs the core on the page where no worker can). Results stay at the native processing resolution; the viewport and the export enlarge them nearest-neighbor. `dither.ts` maps every algorithm to its method; `diffuse.ts` runs every error diffusion (kernels, Ostromoukhov's variable weights, Riemersma's Hilbert curve, Knuth's dot diffusion) over a quantizer that decides each pixel, 1-bit or palette, and hands the error of transparent neighbors to the others. `color.ts` converts to linear light (the opt-in `linear` setting dithers in it) and OKLab (palette matching, Knoll and Yliluoma mixes, extraction's k-means). `settings.ts` holds the settings type and defaults, including the 1-bit `threshold`, the `scan` order (`SCAN_DEFAULTS` must match `dither.ts`; a unit test checks) and the `seed` of random dither and the noise filter. Keep it DOM-free so it stays testable and worker-safe. Animated GIF notes live in `src/lib/editor/CLAUDE.md`.
- `src/lib/algorithm-guides.ts` and `src/lib/palette-guides.ts` — the long-form copy of the algorithm and palette pages (FAQ entries double as FAQPage data). Palette pages cover the best-known presets; link palettes with `paletteHref()`, which picks the page or the gallery card.
- `src/lib/palettes.ts` — preset palettes (hex values from each system's reference) with their default match mode ("color" or "brightness"). `src/lib/palette-import.ts` parses pasted text or palette files (Lospec's HEX, GPL, PAL, Paint.NET TXT) into the custom palette.
- `src/contexts/editor-context.tsx` — the editor provider; its state transitions live in `editor-reducer.ts`. Components call `update()` while a control is being dragged (a still image gets quick previews, at most `PREVIEW_SIDE` pixels) and `commit()` when a value settles; the provider renders once per commit and drops stale results. The canvas draws `shownResult()`.
- `src/components/editor/` — editor UI. The control panel is mounted once and laid out by CSS (no JS breakpoint switching, no duplicate IDs).

## Conventions

- **Design tokens only.** Use the Tailwind theme tokens (`bg-ink`, `text-paper-dim`, `text-safelight`, `text-label`, `text-caps`, …) instead of arbitrary values like `text-[10px]` or `text-[var(--x)]`. Add a token before adding a one-off value. The token names (`ink`, `paper`, `safelight`) predate the current identity and are due for a rename; their values are the console's.
- **Dark only.** The identity ("Enhance") is an 80s image-analysis console: near-black blue screen (`ink`), blue-white scan text (`paper`), square corners, and a single yellow reticle accent (`safelight`) reserved for focus, the cursor over an image and active or processing states, never decoration and never the only cue. Hover goes to white (`paper-hot`); error text uses `danger`. There is no light theme.
- **Type.** Sixtyfour (`font-display`, SCAN axis) only for titles from 28px up and numbers from 22px up, always with `text-glow`; everything else is Azeret Mono. Control labels are sentence case (`text-label`); section heads, card meta and column titles are tracked caps (`text-caps`). Primary buttons have a cut corner, secondary buttons corner brackets.
- **Effects stay in the chrome.** `scanlines` is a static background layer for chrome surfaces (panels, headers, the landing); glow only on Sixtyfour. Neither ever goes over the user's image: images sit on the neutral `ink-sunken` well (#0B0B0B), enlarged nearest-neighbor. Contrast is measured without the glow.
- **Keep it light.** Ask before adding runtime dependencies. Prefer platform APIs (Canvas 2D, WebGL, Workers) over graphics libraries.
- **Accessibility is a gate.** Every route must pass axe; interactive canvases need keyboard equivalents; respect `prefers-reduced-motion`; auto-advancing or moving content needs a pause control.
- **Preserve URLs.** `/`, `/editor`, `/algorithms` and the `#algorithm-<slug>` anchors are public; do not break them.
- Prettier with the Tailwind plugin formats everything (`npm run lint:prettier`).
- Commits: conventional style (`feat:`, `fix:`, `refactor:`, `perf:`, `chore:`).
