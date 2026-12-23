import type { Animation } from "./animation";
import { cropPixels, type Crop } from "./crop";
import { GifLimitError, TooManyColorsError } from "./gif/errors";
import { sameValue } from "./history";
import {
  createStageCache,
  renderPixels,
  renderText,
  resolveAnimationPalette,
  type StageCache,
} from "./pipeline";
import { clonePixels, type Pixels } from "./pixels";
import type { PlatesOptions } from "./export-plates";
import type { SvgOptions } from "./export-svg";
import { encodePng } from "./png";
import { renderSize, type EditorSettings } from "./settings";

/**
 * A rendered frame on its way to the page: a bitmap made here when the
 * browser can, so the page only draws it, else the pixels.
 */
export type RenderedImage =
  | { kind: "bitmap"; bitmap: ImageBitmap }
  | { kind: "pixels"; pixels: Pixels };

export type WorkerRequest =
  /**
   * The image to render: one frame for a still image, every frame for an
   * animation. With `frames`, a new image, kept as `source` (sent with its
   * buffers transferred: the engine owns them from then on); without, the
   * image kept as `source` again (one brought back by Undo, another part of
   * it). With `crop`, only that part of it: all of it stays kept.
   */
  | { type: "source"; source: number; frames?: Pixels[]; crop?: Crop }
  /** Forgets the image kept as `source`: it won't come back. */
  | { type: "drop"; source: number }
  /** Renders the frames listed in `order`, one message per frame. */
  | { type: "render"; id: number; settings: EditorSettings; order: number[] }
  /**
   * A render of a still image while a control is dragged, at full size.
   * Only the latest preview runs; previews and renders don't cancel each
   * other.
   */
  | { type: "preview"; id: number; settings: EditorSettings }
  /** A frame as a PNG, enlarged `factor` times. */
  | {
      type: "export-png";
      id: number;
      settings: EditorSettings;
      frame: number;
      factor: number;
      pixelsPerMeter?: number;
    }
  /**
   * A frame as a ZIP of PNGs, enlarged `factor` times: one plate per ink, in
   * register, and the image they print.
   */
  | {
      type: "export-plates";
      id: number;
      settings: EditorSettings;
      frame: number;
      factor: number;
      options: PlatesOptions;
    }
  /** Which inks of a frame print anything: the plates an export writes. */
  | {
      type: "plate-inks";
      id: number;
      settings: EditorSettings;
      frame: number;
      paperless: boolean;
    }
  /**
   * A frame as an SVG: a layer per ink, the dots of a screen as smooth
   * outlines, any other look as the outline of its pixels.
   */
  | {
      type: "export-svg";
      id: number;
      settings: EditorSettings;
      frame: number;
      options: SvgOptions;
    }
  /** A frame of an ASCII render as plain text: a character per cell. */
  | {
      type: "export-text";
      id: number;
      settings: EditorSettings;
      frame: number;
    }
  /** Every frame as an animated GIF, enlarged `factor` times. */
  | {
      type: "export-gif";
      id: number;
      settings: EditorSettings;
      delays: number[];
      loop: number;
      factor: number;
    }
  | { type: "decode-gif"; id: number; bytes: Uint8Array<ArrayBuffer> };

export type WorkerError =
  | { kind: "limit"; limit: GifLimitError["limit"]; max: number }
  | { kind: "colors" }
  /** The browser can't encode a PNG here (no CompressionStream). */
  | { kind: "unsupported" }
  | { kind: "other" };

export type WorkerResponse =
  | {
      type: "frame";
      id: number;
      index: number;
      image: RenderedImage;
      palette: string[] | null;
      done: number;
      total: number;
    }
  | { type: "done"; id: number }
  /** A newer request replaced this render or preview before it finished. */
  | { type: "cancelled"; id: number }
  | { type: "decoded"; id: number; animation: Animation | null }
  | { type: "progress"; id: number; done: number; total: number }
  | { type: "exported"; id: number; blob: Blob }
  /** The ids of the inks (see `Ink`), in printing order. */
  | { type: "inks"; id: number; inks: string[] }
  | { type: "encoded"; id: number; bytes: Uint8Array<ArrayBuffer> }
  | { type: "error"; id: number; message: string; error: WorkerError };

export type Post = (
  response: WorkerResponse,
  transfer?: Transferable[],
) => void;

/**
 * Bytes of intermediate images (downscaled, filtered) kept for the next
 * render: a slider that only changes the dither skips the stages before it.
 */
const STAGE_BUDGET = 64 * 2 ** 20;
/**
 * Bytes of rendered frames kept for saving, so a save encodes what is on
 * screen without rendering it again. A still image always fits (at most
 * 2000 × 2000); an animation past this renders again when saved.
 */
const RESULT_BUDGET = 48 * 2 ** 20;

/** The type of a text export: its block shades are not ASCII. */
const TEXT_TYPE = "text/plain;charset=utf-8";

class ExportUnsupportedError extends Error {}

/**
 * The render engine behind the render worker: the source frames, renders,
 * previews, exports and the GIF codec, behind a message protocol. It runs
 * in the worker (render.worker.ts), on the main thread when no worker can
 * (RenderClient loads it on demand), and in tests. Returns the message
 * handler. With `bitmaps` false, frames go out as pixels even where this
 * thread could make bitmaps.
 */
export function createRenderCore(
  post: Post,
  { bitmaps = true }: { bitmaps?: boolean } = {},
) {
  // The source frames live here, so each render only sends settings. Images
  // replaced stay too, until dropped: Undo can bring one back.
  const sources = new Map<number, Pixels[]>();
  let current = 0;
  let frames: Pixels[] = [];
  // Only the latest render keeps going; older ones stop at their next frame.
  let latestRender = 0;
  let latestPreview = 0;
  const stages = createStageCache(STAGE_BUDGET);
  // The frames of the latest render, while they fit the budget.
  let kept: {
    settings: EditorSettings;
    frames: (Pixels | undefined)[];
  } | null = null;
  let makeBitmaps =
    bitmaps &&
    typeof createImageBitmap === "function" &&
    typeof ImageData === "function";

  // A macrotask tick, so messages that arrived meanwhile (a newer render)
  // are handled between two frames.
  const channel = new MessageChannel();
  const ticks: (() => void)[] = [];
  channel.port1.onmessage = () => ticks.shift()?.();
  const tick = () =>
    new Promise<void>((resolve) => {
      ticks.push(resolve);
      channel.port2.postMessage(null);
    });

  /** Bytes of one rendered frame. */
  const frameBytes = (settings: EditorSettings) => {
    const { width, height } = renderSize(frames[0], settings);
    return width * height * 4;
  };

  /**
   * The stage cache, when every frame's stages fit it: an animation that
   * doesn't would evict each frame before its next render needs it.
   */
  const stagesFor = (settings: EditorSettings, count = frames.length) =>
    count * frameBytes(settings) * 2 <= STAGE_BUDGET ? stages : undefined;

  /** The palette every frame of an animation shares, or undefined. */
  const sharedPalette = (settings: EditorSettings, cache?: StageCache) =>
    frames.length > 1
      ? resolveAnimationPalette(frames, settings, cache)
      : undefined;

  async function toImage(
    pixels: Pixels,
    keep: boolean,
  ): Promise<{ image: RenderedImage; transfer: Transferable[] }> {
    if (makeBitmaps) {
      try {
        const bitmap = await createImageBitmap(
          new ImageData(pixels.data, pixels.width, pixels.height),
        );
        return { image: { kind: "bitmap", bitmap }, transfer: [bitmap] };
      } catch {
        // Not from this thread: the page makes them from here on.
        makeBitmaps = false;
      }
    }
    // A kept frame stays here, so the page gets a copy.
    const sent = keep ? clonePixels(pixels) : pixels;
    return {
      image: { kind: "pixels", pixels: sent },
      transfer: [sent.data.buffer],
    };
  }

  async function render({
    id,
    settings,
    order,
  }: Extract<WorkerRequest, { type: "render" }>) {
    latestRender = id;
    if (!frames.length) throw new Error("No source image");
    const source = frames;
    const cache = stagesFor(settings);
    // One palette for every frame ("From image" would differ per frame).
    const palette = sharedPalette(settings, cache);
    const own =
      source.length * frameBytes(settings) <= RESULT_BUDGET
        ? { settings, frames: [] as (Pixels | undefined)[] }
        : null;
    kept = own;

    for (let n = 0; n < order.length; n++) {
      // Yield before every frame, the first too: a newer request already in
      // the queue cancels this one before it renders anything.
      await tick();
      if (latestRender !== id || frames !== source) {
        return post({ type: "cancelled", id });
      }
      const index = order[n];
      const result = renderPixels(source[index], settings, {
        dither: true,
        palette,
        stages: cache,
      });
      if (own) own.frames[index] = result.pixels;
      const { image, transfer } = await toImage(result.pixels, !!own);
      post(
        {
          type: "frame",
          id,
          index,
          image,
          palette: result.palette,
          done: n + 1,
          total: order.length,
        },
        transfer,
      );
    }
    post({ type: "done", id });
  }

  async function preview({
    id,
    settings,
  }: Extract<WorkerRequest, { type: "preview" }>) {
    latestPreview = id;
    await tick();
    if (latestPreview !== id) return post({ type: "cancelled", id });
    if (!frames.length) throw new Error("No source image");
    const result = renderPixels(frames[0], settings, {
      dither: true,
      stages: stagesFor(settings, 1),
    });
    const { image, transfer } = await toImage(result.pixels, false);
    post(
      {
        type: "frame",
        id,
        index: 0,
        image,
        palette: result.palette,
        done: 1,
        total: 1,
      },
      transfer,
    );
    post({ type: "done", id });
  }

  /** A frame as rendered for `settings`: kept, or rendered again. */
  function renderedFrame(settings: EditorSettings, index: number) {
    const own =
      kept && sameValue(kept.settings, settings) ? kept.frames[index] : null;
    if (own) return own;
    const cache = stagesFor(settings);
    return renderPixels(frames[index], settings, {
      dither: true,
      palette: sharedPalette(settings, cache),
      stages: cache,
    }).pixels;
  }

  async function exportPng({
    id,
    settings,
    frame,
    factor,
    pixelsPerMeter,
  }: Extract<WorkerRequest, { type: "export-png" }>) {
    if (typeof CompressionStream === "undefined") {
      throw new ExportUnsupportedError("No CompressionStream");
    }
    if (!frames[frame]) throw new Error("No source image");
    const blob = await encodePng(renderedFrame(settings, frame), factor, {
      pixelsPerMeter,
    });
    post({ type: "exported", id, blob });
  }

  /**
   * A frame as its plates, with the image the dither saw. The less common
   * exports load when one is asked for: the render as plates and its writer.
   */
  async function separate(
    settings: EditorSettings,
    frame: number,
    paperless = false,
  ) {
    const { renderSeparation } = await import("./separation");
    if (!frames[frame]) throw new Error("No source image");
    const cache = stagesFor(settings);
    return renderSeparation(frames[frame], settings, {
      palette: sharedPalette(settings, cache),
      stages: cache,
      paperless,
    });
  }

  async function plateInks({
    id,
    settings,
    frame,
    paperless,
  }: Extract<WorkerRequest, { type: "plate-inks" }>) {
    const { separation } = await separate(settings, frame, paperless);
    post({ type: "inks", id, inks: separation.inks.map((ink) => ink.id) });
  }

  async function exportPlates({
    id,
    settings,
    frame,
    factor,
    options,
  }: Extract<WorkerRequest, { type: "export-plates" }>) {
    // Only the PNGs need the browser to compress.
    if (options.files === "png" && typeof CompressionStream === "undefined") {
      throw new ExportUnsupportedError("No CompressionStream");
    }
    const [{ separation, pixels }, { platesZip }] = await Promise.all([
      separate(settings, frame, options.paperless),
      import("./export-plates"),
    ]);
    post({
      type: "exported",
      id,
      blob: await platesZip(separation, factor, options, pixels, settings),
    });
  }

  async function exportSvg({
    id,
    settings,
    frame,
    options,
  }: Extract<WorkerRequest, { type: "export-svg" }>) {
    const [{ separation, pixels }, { inkShapes, separationSvg, SVG_TYPE }] =
      await Promise.all([separate(settings, frame), import("./export-svg")]);
    const pieces = separationSvg(
      separation,
      inkShapes(pixels, settings, separation),
      options,
    );
    post({ type: "exported", id, blob: new Blob(pieces, { type: SVG_TYPE }) });
  }

  function exportText({
    id,
    settings,
    frame,
  }: Extract<WorkerRequest, { type: "export-text" }>) {
    if (!frames[frame]) throw new Error("No source image");
    const text = renderText(frames[frame], settings, stagesFor(settings));
    post({
      type: "exported",
      id,
      blob: new Blob([text], { type: TEXT_TYPE }),
    });
  }

  async function exportGif({
    id,
    settings,
    delays,
    loop,
    factor,
  }: Extract<WorkerRequest, { type: "export-gif" }>) {
    // The GIF codec loads with the first animation: most images are stills.
    // Before anything is read here, so the export runs in one go after it.
    const { encodeAnimationFrames } = await import("./animation");
    if (frames.length < 2) throw new Error("No animation");
    const source = frames;
    const own =
      kept &&
      sameValue(kept.settings, settings) &&
      source.every((_, i) => kept?.frames[i])
        ? (kept.frames as Pixels[])
        : null;
    const cache = own ? undefined : stagesFor(settings);
    const palette = own ? undefined : sharedPalette(settings, cache);
    // Rendering again (when the frames weren't kept) and encoding each count
    // for half of the progress.
    const rendering = own ? 0 : source.length;
    const total = rendering + source.length;
    const bytes = encodeAnimationFrames(
      source.length,
      (index) => {
        if (own) return own[index];
        post({ type: "progress", id, done: index, total });
        return renderPixels(source[index], settings, {
          dither: true,
          palette,
          stages: cache,
        }).pixels;
      },
      delays,
      loop,
      factor,
      (done) => post({ type: "progress", id, done: rendering + done, total }),
    );
    post({ type: "encoded", id, bytes }, [bytes.buffer]);
  }

  function fail(id: number, error: unknown) {
    post({
      type: "error",
      id,
      message: error instanceof Error ? error.message : String(error),
      error:
        error instanceof GifLimitError
          ? { kind: "limit", limit: error.limit, max: error.max }
          : error instanceof TooManyColorsError
            ? { kind: "colors" }
            : error instanceof ExportUnsupportedError
              ? { kind: "unsupported" }
              : { kind: "other" },
    });
  }

  /** Makes `next` the image to render, forgetting what belonged to the last. */
  function show(source: number, next: Pixels[]) {
    current = source;
    frames = next;
    // Whatever was running or kept belongs to the previous image.
    latestRender = 0;
    latestPreview = 0;
    kept = null;
    stages.clear();
  }

  return async function handle(message: WorkerRequest) {
    if (message.type === "source") {
      const { source, crop } = message;
      if (message.frames) sources.set(source, message.frames);
      const kept = sources.get(source) ?? [];
      return show(
        source,
        crop ? kept.map((frame) => cropPixels(frame, crop)) : kept,
      );
    }
    if (message.type === "drop") {
      sources.delete(message.source);
      if (message.source === current) show(0, []);
      return;
    }

    try {
      switch (message.type) {
        case "render":
          return await render(message);
        case "preview":
          return await preview(message);
        case "export-png":
          return await exportPng(message);
        case "export-plates":
          return await exportPlates(message);
        case "plate-inks":
          return await plateInks(message);
        case "export-svg":
          return await exportSvg(message);
        case "export-text":
          return exportText(message);
        case "export-gif":
          return await exportGif(message);
        case "decode-gif": {
          const { decodeAnimation } = await import("./animation");
          const animation = decodeAnimation(message.bytes);
          return post(
            { type: "decoded", id: message.id, animation },
            animation?.frames.map((frame) => frame.data.buffer) ?? [],
          );
        }
      }
    } catch (error) {
      fail(message.id, error);
    }
  };
}
