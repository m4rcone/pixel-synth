import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cropPixels } from "../crop";
import { GifLimitError, TooManyColorsError } from "../gif/errors";
import { renderPixels } from "../pipeline";
import { createPixels, type Pixels } from "../pixels";
import {
  ExportUnsupportedError,
  RenderCancelledError,
  RenderClient,
  type RenderPort,
} from "../render-client";
import {
  createRenderCore,
  type WorkerError,
  type WorkerResponse,
} from "../render-core";
import { DEFAULT_SETTINGS, type EditorSettings } from "../settings";

/** A stand-in for ImageBitmap that keeps its pixels, for checks. */
class FakeBitmap {
  closed = false;
  constructor(
    readonly image: {
      data: Uint8ClampedArray<ArrayBuffer>;
      width: number;
      height: number;
    },
  ) {}
  get width() {
    return this.image.width;
  }
  get height() {
    return this.image.height;
  }
  close() {
    this.closed = true;
  }
}

beforeEach(() => {
  vi.stubGlobal(
    "ImageData",
    class {
      constructor(
        readonly data: Uint8ClampedArray,
        readonly width: number,
        readonly height: number,
      ) {}
    },
  );
  vi.stubGlobal(
    "createImageBitmap",
    async (image: FakeBitmap["image"]) => new FakeBitmap(image),
  );
});
afterEach(() => vi.unstubAllGlobals());

function gradient(width: number, height: number): Pixels {
  const pixels = createPixels(width, height);
  pixels.data.forEach(
    (_, i) => (pixels.data[i] = i % 4 === 3 ? 255 : (i * 13) % 256),
  );
  return pixels;
}

/**
 * The real engine behind a worker's boundary: messages are cloned, and
 * transferred buffers move (they read as empty on the sending side).
 */
function fakeWorker() {
  const sent: string[] = [];
  let alive = true;
  const port: RenderPort & { crash(): void; sent: string[] } = {
    sent,
    onmessage: null,
    onerror: null,
    postMessage(message, transfer) {
      sent.push(message.type);
      const copy = structuredClone(message, { transfer });
      setTimeout(() => alive && void handle(copy));
    },
    terminate() {
      alive = false;
    },
    crash() {
      alive = false;
      port.onerror?.({ message: "Worker crashed" } as ErrorEvent);
    },
  };
  const handle = createRenderCore(
    (response: WorkerResponse, transfer = []) => {
      const copy = structuredClone(response, { transfer });
      setTimeout(
        () =>
          alive &&
          port.onmessage?.({ data: copy } as MessageEvent<WorkerResponse>),
      );
    },
    { bitmaps: false },
  );
  return port;
}

/** The engine on this thread, as RenderClient runs it without a worker. */
async function localEngine(): Promise<RenderPort> {
  const port: RenderPort = {
    onmessage: null,
    onerror: null,
    postMessage: (message) => void handle(message),
    terminate: () => {},
  };
  const handle = createRenderCore(
    (data) => port.onmessage?.({ data } as MessageEvent<WorkerResponse>),
    { bitmaps: false },
  );
  return port;
}

const PALETTE: EditorSettings = {
  ...DEFAULT_SETTINGS,
  color: { ...DEFAULT_SETTINGS.color, mode: "palette", palette: "gameboy" },
};

const expected = (source: Pixels, settings: EditorSettings) =>
  renderPixels(source, settings, { dither: true }).pixels.data;

describe("RenderClient", () => {
  it("moves the source to the worker instead of copying it", async () => {
    const worker = fakeWorker();
    const client = new RenderClient({ worker: () => worker });
    const source = gradient(32, 24);
    const original = new Uint8ClampedArray(source.data);
    client.setSource([source], []);
    // Only the size stays readable here.
    expect(source.data.byteLength).toBe(0);
    expect(source.width).toBe(32);

    const frame = await client.render(PALETTE);
    const bitmap = frame.bitmap as unknown as FakeBitmap;
    expect(bitmap.image.data).toEqual(
      expected({ data: original, width: 32, height: 24 }, PALETTE),
    );
    // The same frames again (an effect run twice) aren't sent twice.
    client.setSource([source], []);
    expect(worker.sent.filter((type) => type === "source")).toHaveLength(1);
  });

  it("brings an image back without sending it again, and drops it", async () => {
    const worker = fakeWorker();
    const client = new RenderClient({ worker: () => worker });
    const first = gradient(20, 10);
    const original = new Uint8ClampedArray(first.data);
    const second = gradient(10, 20);
    client.setSource([first], []);
    client.setSource([second], []);
    // Undo of the replace: the worker still has the first image.
    client.setSource([first], []);
    const frame = await client.render(PALETTE);
    expect((frame.bitmap as unknown as FakeBitmap).image.data).toEqual(
      expected({ data: original, width: 20, height: 10 }, PALETTE),
    );
    client.dropSource([second]);
    client.dropSource([second]);
    client.clear();
    expect(worker.sent).toEqual([
      "source",
      "source",
      "source",
      "render",
      "drop",
      "source",
    ]);
  });

  it("renders a part of an image it sent once, at the part's own size", async () => {
    const source = gradient(64, 48);
    const whole = { ...source, data: new Uint8ClampedArray(source.data) };
    const crop = {
      turns: 1,
      mirrored: false,
      x: 4,
      y: 8,
      width: 32,
      height: 40,
    };
    const cut = cropPixels(whole, crop);
    const worker = fakeWorker();
    const client = new RenderClient({ worker: () => worker });
    client.setSource([source]);
    // Opened at half its size: a dot to every two pixels of the part.
    const size = { width: 32, height: 40, opening: 0.5 };
    client.setSource([source], [], { crop, size });
    client.setSource([source], [], { crop, size });
    expect(worker.sent).toEqual(["source", "source"]);
    const { bitmap } = await client.render(PALETTE);
    expect(bitmap).toMatchObject({ width: 16, height: 20 });
    expect((bitmap as unknown as FakeBitmap).image.data).toEqual(
      expected(cut, { ...PALETTE, scale: 0.5 }),
    );

    // All of it again.
    client.setSource([source]);
    const again = await client.render({ ...PALETTE, scale: 1 });
    expect((again.bitmap as unknown as FakeBitmap).image.data).toEqual(
      expected(whole, { ...PALETTE, scale: 1 }),
    );
  });

  it("renders the same part on this thread once the worker fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const source = gradient(24, 16);
    const whole = { ...source, data: new Uint8ClampedArray(source.data) };
    const crop = {
      turns: 3,
      mirrored: true,
      x: 1,
      y: 2,
      width: 12,
      height: 20,
    };
    const settings = { ...PALETTE, scale: 1 };
    const worker = fakeWorker();
    const client = new RenderClient({
      worker: () => worker,
      local: localEngine,
      // Its pixels, as the bitmaps on the page have them.
      readBack: () => [whole],
    });
    const part = { crop, size: { width: 12, height: 20 } };
    client.setSource([source], [], part);
    worker.crash();
    const { bitmap } = await client.render(settings);
    expect((bitmap as unknown as FakeBitmap).image.data).toEqual(
      expected(cropPixels(whole, crop), settings),
    );
    // And another one, now that there is no worker.
    const other = { ...crop, turns: 0, height: 10 };
    client.setSource([source], [], {
      crop: other,
      size: { width: 12, height: 10 },
    });
    const next = await client.render(settings);
    expect((next.bitmap as unknown as FakeBitmap).image.data).toEqual(
      expected(cropPixels(whole, other), settings),
    );
  });

  it("rejects a render replaced by a newer one", async () => {
    const client = new RenderClient({ worker: fakeWorker });
    const frames = [gradient(16, 16), gradient(16, 16), gradient(16, 16)];
    client.setSource(frames, []);
    const first = client.renderFrames(DEFAULT_SETTINGS, [0, 1, 2], () => {});
    const second = client.renderFrames(PALETTE, [0, 1, 2], () => {});
    await expect(first).rejects.toBeInstanceOf(RenderCancelledError);
    await expect(second).resolves.toBeUndefined();
  });

  it("hands frames over in order, and settles after the last one", async () => {
    const client = new RenderClient({ worker: fakeWorker });
    client.setSource([gradient(8, 8), gradient(8, 8), gradient(8, 8)], []);
    const seen: number[] = [];
    await client.renderFrames(PALETTE, [2, 0, 1], (index, frame, done) => {
      expect(frame.bitmap).toBeInstanceOf(FakeBitmap);
      seen.push(index, done);
    });
    expect(seen).toEqual([2, 1, 0, 2, 1, 3]);
  });

  it("renders on this thread from the bitmaps once the worker fails", async () => {
    const worker = fakeWorker();
    const source = gradient(20, 10);
    const original = new Uint8ClampedArray(source.data);
    const readBack = vi.fn((bitmaps: ImageBitmap[]) =>
      bitmaps.map(() => ({
        data: new Uint8ClampedArray(original),
        width: 20,
        height: 10,
      })),
    );
    const client = new RenderClient({
      worker: () => worker,
      local: localEngine,
      readBack,
    });
    const shown = new FakeBitmap({ data: original, width: 20, height: 10 });
    client.setSource([source], [shown as unknown as ImageBitmap]);
    const rendering = client.render(PALETTE);
    worker.crash();
    const frame = await rendering;
    expect(readBack).toHaveBeenCalledOnce();
    expect((frame.bitmap as unknown as FakeBitmap).image.data).toEqual(
      expected({ data: original, width: 20, height: 10 }, PALETTE),
    );
    // Later requests stay on this thread.
    await expect(client.render(DEFAULT_SETTINGS)).resolves.toBeTruthy();
    expect(readBack).toHaveBeenCalledOnce();
  });

  it("reads an image that went to a failed worker back from its bitmaps", async () => {
    const worker = fakeWorker();
    const readBack = vi.fn((bitmaps: ImageBitmap[]) =>
      bitmaps.map((bitmap) => {
        const { image } = bitmap as unknown as FakeBitmap;
        return { ...image, data: new Uint8ClampedArray(image.data) };
      }),
    );
    const client = new RenderClient({
      worker: () => worker,
      local: localEngine,
      readBack,
    });
    const bitmapOf = ({ data, width, height }: Pixels) =>
      new FakeBitmap({ data: new Uint8ClampedArray(data), width, height });
    const first = gradient(20, 10);
    const firstBitmap = bitmapOf(first);
    const second = gradient(10, 20);
    client.setSource([first], [firstBitmap as unknown as ImageBitmap]);
    client.setSource([second], [bitmapOf(second) as unknown as ImageBitmap]);
    const rendering = client.render(PALETTE);
    worker.crash();
    await rendering;
    // Undo of the replace, on this thread now: the first image's pixels
    // went to the failed worker.
    client.setSource([first], [firstBitmap as unknown as ImageBitmap]);
    const frame = await client.render(PALETTE);
    expect((frame.bitmap as unknown as FakeBitmap).image.data).toEqual(
      expected(firstBitmap.image, PALETTE),
    );
    expect(readBack).toHaveBeenCalledTimes(2);
  });

  it("renders on this thread without workers, the source untouched", async () => {
    const client = new RenderClient({ worker: () => null, local: localEngine });
    const source = gradient(12, 12);
    client.setSource([source], []);
    expect(source.data.byteLength).toBe(12 * 12 * 4);
    const frame = await client.render(PALETTE);
    expect((frame.bitmap as unknown as FakeBitmap).image.data).toEqual(
      expected(source, PALETTE),
    );
  });

  it("keeps the bytes it decodes, for a retry on this thread", async () => {
    const client = new RenderClient({ worker: fakeWorker });
    const bytes = new Uint8Array([
      71, 73, 70, 56, 57, 97, 1, 0, 1, 0, 0, 0, 0, 59,
    ]);
    await client.decodeAnimation(bytes).catch(() => null);
    expect(bytes.byteLength).toBe(14);
  });

  it("turns engine errors back into their classes", async () => {
    // A worker that fails every request with the next error in line.
    const errors: WorkerError[] = [
      { kind: "colors" },
      { kind: "limit", limit: "frames", max: 300 },
      { kind: "unsupported" },
      { kind: "other" },
    ];
    const port: RenderPort = {
      onmessage: null,
      onerror: null,
      postMessage(message) {
        if (message.type === "source" || message.type === "drop") return;
        const error = errors.shift()!;
        setTimeout(() =>
          port.onmessage?.({
            data: { type: "error", id: message.id, message: "Nope", error },
          } as MessageEvent<WorkerResponse>),
        );
      },
      terminate() {},
    };
    const client = new RenderClient({ worker: () => port });
    const animation = { delays: [10, 10], loop: 0 };
    await expect(
      client.exportGif(PALETTE, animation, 1),
    ).rejects.toBeInstanceOf(TooManyColorsError);
    await expect(client.decodeAnimation(new Uint8Array(8))).rejects.toEqual(
      new GifLimitError("frames", 300),
    );
    await expect(client.exportPng(PALETTE, 0, 1)).rejects.toBeInstanceOf(
      ExportUnsupportedError,
    );
    await expect(client.render(PALETTE)).rejects.toThrow("Nope");
  });

  it("fails what was pending once disposed", async () => {
    const client = new RenderClient({ worker: fakeWorker });
    client.setSource([gradient(8, 8)], []);
    const rendering = client.render(PALETTE);
    client.dispose();
    await expect(rendering).rejects.toThrow("Renderer disposed");
  });
});
