import type { Animation } from "./animation";
import type { Crop } from "./crop";
import { GifLimitError, TooManyColorsError } from "./gif/errors";
import type { Pixels } from "./pixels";
import type { PlatesOptions } from "./export-plates";
import type { SvgOptions } from "./export-svg";
import type {
  RenderedImage,
  WorkerError,
  WorkerRequest,
  WorkerResponse,
} from "./render-core";
import { resolveScale, type EditorSettings, type ImageSize } from "./settings";

/** A render replaced by a newer one (or a new source) before it finished. */
export class RenderCancelledError extends Error {}

/**
 * The browser can't encode a PNG off the page (no CompressionStream): save
 * from a canvas instead.
 */
export class ExportUnsupportedError extends Error {}

/** The worker failed to load or crashed while a request was in flight. */
class WorkerFailedError extends Error {}

/** A rendered frame, ready to draw. */
export type RenderedFrame = { bitmap: ImageBitmap; palette: string[] | null };

type FrameCallback = (
  index: number,
  frame: RenderedFrame,
  done: number,
  total: number,
) => void;

/** What the client needs of a Worker: the real one, or a stand-in. */
export type RenderPort = {
  postMessage(message: WorkerRequest, transfer: Transferable[]): void;
  terminate(): void;
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
};

type Pending = {
  resolve: (value: never) => void;
  reject: (error: Error) => void;
  onFrame?: FrameCallback;
  onProgress?: (done: number, total: number) => void;
  /** Frames are handed over in order, and the request settles after them. */
  chain: Promise<void>;
};

function toError({ message, error }: { message: string; error: WorkerError }) {
  if (error.kind === "limit") return new GifLimitError(error.limit, error.max);
  if (error.kind === "colors") return new TooManyColorsError(message);
  if (error.kind === "unsupported") return new ExportUnsupportedError(message);
  return new Error(message);
}

function startWorker(): RenderPort | null {
  if (typeof Worker === "undefined") return null;
  return new Worker(new URL("./render.worker.ts", import.meta.url), {
    type: "module",
  });
}

/**
 * The render engine on this thread, behind the worker's protocol: where
 * workers are unavailable or the worker failed. Loaded on demand.
 */
async function startLocal(): Promise<RenderPort> {
  const { createRenderCore } = await import("./render-core");
  let stopped = false;
  const port: RenderPort = {
    onmessage: null,
    onerror: null,
    postMessage: (message) => void handle(message),
    terminate: () => {
      stopped = true;
    },
  };
  const handle = createRenderCore((data) => {
    if (!stopped) port.onmessage?.({ data } as MessageEvent<WorkerResponse>);
  });
  return port;
}

async function toBitmap(image: RenderedImage) {
  if (image.kind === "bitmap") return image.bitmap;
  const { data, width, height } = image.pixels;
  return createImageBitmap(new ImageData(data, width, height));
}

/**
 * RGBA pixels drawn from bitmaps, through one canvas: the source again once
 * its frames went to a worker that failed.
 */
function readBackPixels(bitmaps: ImageBitmap[]): Pixels[] {
  if (!bitmaps.length) return [];
  const { width, height } = bitmaps[0];
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable");
  return bitmaps.map((bitmap) => {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0);
    return { data: ctx.getImageData(0, 0, width, height).data, width, height };
  });
}

/** The image to render: its frames and their bitmaps, and a part of them. */
type Source = {
  frames: Pixels[];
  bitmaps: ImageBitmap[];
  /** What to render of every frame, when not all: a crop, and its size. */
  part?: { crop: Crop; size: ImageSize };
};

const sameFrames = (a: Pixels[], b: Pixels[]) =>
  a.length === b.length && a.every((frame, i) => frame === b[i]);

/** Frames whose pixels went to a worker: only their sizes are left here. */
const moved = (frames: Pixels[]) =>
  frames.length > 0 && frames[0].data.byteLength === 0;

/**
 * Runs the image pipeline off the main thread. Renders are cooperative: a
 * new render stops an animation render that is still going (its promise
 * rejects with {@link RenderCancelledError}); callers decide which results
 * are still relevant. Without a worker, or once it fails, the same engine
 * runs on the main thread.
 */
export class RenderClient {
  private port: RenderPort | null;
  private local: Promise<RenderPort> | null = null;
  private source: Source = { frames: [], bitmaps: [] };
  /** Images the worker keeps, by their first frame: the id it knows them by. */
  private sent = new WeakMap<Pixels, number>();
  private nextSource = 1;
  private pending = new Map<number, Pending>();
  private nextId = 1;

  private startLocal: () => Promise<RenderPort>;
  private readBack: (bitmaps: ImageBitmap[]) => Pixels[];

  /**
   * `worker` starts the worker (null where there is none), `local` the
   * engine on this thread, and `readBack` gets pixels back from bitmaps:
   * stand-ins in tests.
   */
  constructor({
    worker = startWorker,
    local = startLocal,
    readBack = readBackPixels,
  }: {
    worker?: () => RenderPort | null;
    local?: () => Promise<RenderPort>;
    readBack?: (bitmaps: ImageBitmap[]) => Pixels[];
  } = {}) {
    this.startLocal = local;
    this.readBack = readBack;
    this.port = worker();
    const port = this.port;
    if (!port) return;
    port.onmessage = ({ data }) => this.receive(data);
    // A worker that fails to load or crashes never answers: fail what it
    // was doing and render on the main thread from now on.
    port.onerror = (event) => {
      if (this.port !== port) return;
      console.error("Render worker failed", event.message || event);
      port.terminate();
      this.port = null;
      this.rejectPending(new WorkerFailedError("Render worker failed"));
    };
  }

  /**
   * The image to render: one frame for a still image, every frame for an
   * animation, and their bitmaps. The worker becomes the frames' owner:
   * their pixels move there (up to 100 MB for an animation, never copied),
   * and only their sizes stay readable here. It keeps them until
   * {@link dropSource}, so an image set again (Undo of a replace) costs
   * nothing; the bitmaps stand in for the pixels if the worker fails. With
   * `part`, it renders only that part of them, and keeps them all.
   */
  setSource(
    frames: Pixels[],
    bitmaps: ImageBitmap[] = [],
    part?: Source["part"],
  ) {
    // The same frames again (an effect run twice) were already sent.
    if (
      sameFrames(frames, this.source.frames) &&
      part?.crop === this.source.part?.crop
    ) {
      return;
    }
    this.source = { frames, bitmaps, part };
    const crop = part?.crop;
    if (this.port) {
      if (!frames.length) {
        this.port.postMessage({ type: "source", source: 0, frames }, []);
        return;
      }
      const known = this.sent.get(frames[0]);
      if (known !== undefined) {
        this.port.postMessage({ type: "source", source: known, crop }, []);
        return;
      }
      const source = this.nextSource++;
      this.sent.set(frames[0], source);
      const buffers = new Set(frames.map((frame) => frame.data.buffer));
      this.port.postMessage({ type: "source", source, frames, crop }, [
        ...buffers,
      ]);
    } else if (this.local) {
      const pixels = this.pixelsOf(this.source);
      void this.local.then((port) =>
        port.postMessage(
          { type: "source", source: 0, frames: pixels, crop },
          [],
        ),
      );
    }
  }

  /**
   * Lets the worker forget an image for good (up to 100 MB for an
   * animation): it was discarded, or replaced past the point of Undo.
   */
  dropSource(frames: Pixels[]) {
    const source = frames.length ? this.sent.get(frames[0]) : undefined;
    if (source === undefined) return;
    this.sent.delete(frames[0]);
    this.port?.postMessage({ type: "drop", source }, []);
  }

  /** Leaves nothing to render. A render still running stops. */
  clear() {
    this.setSource([], []);
  }

  /** The pixels of `source`, from its bitmaps once they went to a worker. */
  private pixelsOf({ frames, bitmaps }: Source) {
    return moved(frames) ? this.readBack(bitmaps) : frames;
  }

  /** Renders one frame (the only one of a still image). */
  async render(settings: EditorSettings, frame = 0): Promise<RenderedFrame> {
    let rendered: RenderedFrame | null = null;
    await this.renderFrames(settings, [frame], (_, r) => (rendered = r));
    return rendered!;
  }

  /**
   * Renders the frames listed in `order`, calling `onFrame` as each one is
   * ready. Every frame of an animation shares one palette.
   */
  renderFrames(
    settings: EditorSettings,
    order: number[],
    onFrame: FrameCallback,
  ): Promise<void> {
    return this.run((id) => ({ type: "render", id, settings, order }), {
      onFrame,
    });
  }

  /**
   * A render of a still image while a control is dragged: the full-size
   * pixels a render of `settings` gives, so the drag shows the result
   * itself, not a smaller stand-in. Rejects with
   * {@link RenderCancelledError} when a newer preview replaced it.
   */
  async preview(settings: EditorSettings): Promise<RenderedFrame> {
    let rendered: RenderedFrame | null = null;
    await this.run((id) => ({ type: "preview", id, settings }), {
      onFrame: (_, r) => (rendered = r),
    });
    return rendered!;
  }

  /**
   * A frame as a PNG, enlarged `factor` times, from the pixels the worker
   * rendered (never read back from a canvas). Throws an
   * {@link ExportUnsupportedError} where the browser can't encode it there.
   */
  exportPng(
    settings: EditorSettings,
    frame: number,
    factor: number,
    pixelsPerMeter?: number,
  ): Promise<Blob> {
    return this.run((id) => ({
      type: "export-png",
      id,
      settings,
      frame,
      factor,
      pixelsPerMeter,
    }));
  }

  /**
   * A frame as a ZIP: one plate per ink, in register, and the image they
   * print, as PNGs enlarged `factor` times or as SVGs. Throws an
   * {@link ExportUnsupportedError} where the browser can't encode the PNGs.
   */
  exportPlates(
    settings: EditorSettings,
    frame: number,
    factor: number,
    options: PlatesOptions,
  ): Promise<Blob> {
    return this.run((id) => ({
      type: "export-plates",
      id,
      settings,
      frame,
      factor,
      options,
    }));
  }

  /**
   * The ids of the inks of a frame that print anything, in printing order:
   * the ones {@link exportPlates} writes a plate for.
   */
  plateInks(
    settings: EditorSettings,
    frame: number,
    paperless: boolean,
  ): Promise<string[]> {
    return this.run((id) => ({
      type: "plate-inks",
      id,
      settings,
      frame,
      paperless,
    }));
  }

  /**
   * A frame as an SVG, a layer per ink: the dots of a screen as smooth
   * outlines, any other look as the outline of its pixels.
   */
  exportSvg(
    settings: EditorSettings,
    frame: number,
    options: SvgOptions,
  ): Promise<Blob> {
    return this.run((id) => ({
      type: "export-svg",
      id,
      settings,
      frame,
      options,
    }));
  }

  /** A frame of an ASCII render as plain text: a character per cell. */
  exportText(settings: EditorSettings, frame: number): Promise<Blob> {
    return this.run((id) => ({ type: "export-text", id, settings, frame }));
  }

  /**
   * The animation as a GIF, enlarged `factor` times. Throws a
   * {@link TooManyColorsError} past 256 colors.
   */
  exportGif(
    settings: EditorSettings,
    animation: Pick<Animation, "delays" | "loop">,
    factor: number,
    onProgress?: (done: number, total: number) => void,
  ): Promise<Uint8Array<ArrayBuffer>> {
    const { delays, loop } = animation;
    return this.run(
      (id) => ({ type: "export-gif", id, settings, delays, loop, factor }),
      { onProgress },
    );
  }

  /**
   * Decodes an animated GIF (scaled to the animation limits), or null when
   * it has a single frame. Throws a {@link GifLimitError} past the limits.
   */
  decodeAnimation(bytes: Uint8Array<ArrayBuffer>): Promise<Animation | null> {
    return this.run((id, local) => {
      // The worker gets a copy, so the bytes survive for the main-thread
      // fallback if it fails.
      const copy = local ? bytes : bytes.slice();
      return [{ type: "decode-gif", id, bytes: copy }, [copy.buffer]];
    });
  }

  dispose() {
    this.port?.terminate();
    this.port = null;
    void this.local?.then((port) => port.terminate());
    this.rejectPending(new Error("Renderer disposed"));
  }

  /**
   * Sends a request to the worker, or to the engine on this thread without
   * one. The worker starts with the first image, so a worker that won't
   * load can fail while that first request is in flight: the request then
   * reruns on this thread instead of failing.
   */
  private async run<T>(
    message: (
      id: number,
      local: boolean,
    ) => WorkerRequest | [WorkerRequest, Transferable[]],
    callbacks: Pick<Pending, "onFrame" | "onProgress"> = {},
  ): Promise<T> {
    const port = this.port;
    if (port) {
      try {
        return await this.request<T>(port, message, false, callbacks);
      } catch (error) {
        if (!(error instanceof WorkerFailedError)) throw error;
      }
    }
    return this.request<T>(await this.localPort(), message, true, callbacks);
  }

  private localPort() {
    this.local ??= this.startLocal().then((port) => {
      port.onmessage = ({ data }) => this.receive(data);
      // Frames that went to the failed worker come back from their bitmaps.
      port.postMessage(
        {
          type: "source",
          source: 0,
          frames: this.pixelsOf(this.source),
          crop: this.source.part?.crop,
        },
        [],
      );
      return port;
    });
    return this.local;
  }

  private request<T>(
    port: RenderPort,
    message: (
      id: number,
      local: boolean,
    ) => WorkerRequest | [WorkerRequest, Transferable[]],
    local: boolean,
    callbacks: Pick<Pending, "onFrame" | "onProgress">,
  ): Promise<T> {
    const id = this.nextId++;
    const built = message(id, local);
    const [request, transfer] = Array.isArray(built) ? built : [built, []];
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, {
        resolve: resolve as (value: never) => void,
        reject,
        chain: Promise.resolve(),
        ...callbacks,
      });
      port.postMessage(this.sized(request), local ? [] : transfer);
    });
  }

  /**
   * A request with its scale as a number: what a size left to the image
   * stands for is known here, where it was opened, not to the engine.
   */
  private sized(request: WorkerRequest): WorkerRequest {
    const image = this.source.part?.size ?? this.source.frames.at(0);
    if (!image || !("settings" in request)) return request;
    const { settings } = request;
    const scale = resolveScale(settings.scale, image);
    return { ...request, settings: { ...settings, scale } };
  }

  private receive(data: WorkerResponse) {
    const request = this.pending.get(data.id);
    if (!request) {
      // A frame nobody waits for any more.
      if (data.type === "frame" && data.image.kind === "bitmap") {
        data.image.bitmap.close();
      }
      return;
    }
    switch (data.type) {
      case "frame": {
        const { index, image, palette, done, total } = data;
        request.chain = request.chain.then(async () => {
          const bitmap = await toBitmap(image);
          request.onFrame?.(index, { bitmap, palette }, done, total);
        });
        return;
      }
      case "progress":
        request.onProgress?.(data.done, data.total);
        return;
    }
    this.pending.delete(data.id);
    void request.chain.then(
      () => {
        switch (data.type) {
          case "done":
            return request.resolve(undefined as never);
          case "decoded":
            return request.resolve(data.animation as never);
          case "encoded":
            return request.resolve(data.bytes as never);
          case "exported":
            return request.resolve(data.blob as never);
          case "inks":
            return request.resolve(data.inks as never);
          case "cancelled":
            return request.reject(new RenderCancelledError("Render replaced"));
          case "error":
            return request.reject(toError(data));
        }
      },
      (error: unknown) =>
        request.reject(error instanceof Error ? error : new Error(`${error}`)),
    );
  }

  private rejectPending(error: Error) {
    this.pending.forEach(({ reject }) => reject(error));
    this.pending.clear();
  }
}
