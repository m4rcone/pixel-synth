import { describe, expect, it } from "vitest";
import { encodeAnimation } from "../animation";
import { cropPixels } from "../crop";
import { renderPixels, renderText, resolveAnimationPalette } from "../pipeline";
import { createPixels, type Pixels } from "../pixels";
import { encodePng } from "../png";
import {
  createRenderCore,
  type WorkerRequest,
  type WorkerResponse,
} from "../render-core";
import { DEFAULT_SETTINGS, type EditorSettings } from "../settings";

function gradient(width: number, height: number, shift = 0): Pixels {
  const pixels = createPixels(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      pixels.data[i] = (x * 7 + shift) % 256;
      pixels.data[i + 1] = (y * 5 + shift) % 256;
      pixels.data[i + 2] = ((x + y) * 3) % 256;
      pixels.data[i + 3] = 255;
    }
  }
  return pixels;
}

const copy = (frames: Pixels[]) =>
  frames.map(({ data, width, height }) => ({
    data: new Uint8ClampedArray(data),
    width,
    height,
  }));

/** The engine, in this thread, its responses collected in order. */
function engine() {
  const responses: WorkerResponse[] = [];
  const handle = createRenderCore((response) => responses.push(response), {
    bitmaps: false,
  });
  const settled = (id: number) =>
    responses.find(
      (r) =>
        r.id === id &&
        ["done", "cancelled", "error", "exported", "encoded", "inks"].includes(
          r.type,
        ),
    );
  return {
    responses,
    send: (message: WorkerRequest) => handle(message),
    settled,
    frames: (id: number) =>
      responses.flatMap((r) =>
        r.type === "frame" && r.id === id && r.image.kind === "pixels"
          ? [{ index: r.index, pixels: r.image.pixels }]
          : [],
      ),
  };
}

const PALETTE: EditorSettings = {
  ...DEFAULT_SETTINGS,
  scale: 1,
  color: { ...DEFAULT_SETTINGS.color, mode: "palette", palette: "gameboy" },
};
const EXTRACTED: EditorSettings = {
  ...PALETTE,
  color: { ...PALETTE.color, palette: "extracted", extractCount: 4 },
};

describe("render engine", () => {
  it("renders what the pipeline renders, frame by frame", async () => {
    const source = gradient(40, 30);
    const e = engine();
    await e.send({ type: "source", source: 1, frames: copy([source]) });
    await e.send({ type: "render", id: 1, settings: PALETTE, order: [0] });
    expect(e.settled(1)?.type).toBe("done");
    const [{ pixels }] = e.frames(1);
    expect(pixels.data).toEqual(
      renderPixels(source, PALETTE, { dither: true }).pixels.data,
    );
  });

  it("gives every frame the colors of the whole animation", async () => {
    // Extracted from every frame together: a palette per frame would
    // flicker, and past a GIF's 256 colors it couldn't be saved.
    const frames = [0, 90, 180].map((shift) => gradient(40, 30, shift));
    const palette = resolveAnimationPalette(frames, EXTRACTED)!;
    expect(palette).toHaveLength(4);
    const e = engine();
    await e.send({ type: "source", source: 1, frames: copy(frames) });
    await e.send({
      type: "render",
      id: 1,
      settings: EXTRACTED,
      order: [1, 0, 2],
    });
    const seen = new Set<string>();
    for (const { pixels } of e.frames(1)) {
      for (let i = 0; i < pixels.data.length; i += 4) {
        const color = [...pixels.data.subarray(i, i + 3)];
        seen.add(
          `#${color.map((v) => v.toString(16).padStart(2, "0")).join("")}`,
        );
      }
    }
    expect(e.frames(1).map(({ index }) => index)).toEqual([1, 0, 2]);
    expect([...seen].sort()).toEqual(
      palette.map((color) => color.toLowerCase()).sort(),
    );
  });

  it("stops an animation render once a newer one arrives", async () => {
    const frames = [
      gradient(20, 20),
      gradient(20, 20, 40),
      gradient(20, 20, 80),
    ];
    const e = engine();
    await e.send({ type: "source", source: 1, frames: copy(frames) });
    const first = e.send({
      type: "render",
      id: 1,
      settings: DEFAULT_SETTINGS,
      order: [0, 1, 2],
    });
    const second = e.send({
      type: "render",
      id: 2,
      settings: PALETTE,
      order: [2, 0, 1],
    });
    await Promise.all([first, second]);
    expect(e.settled(1)?.type).toBe("cancelled");
    expect(e.frames(1)).toEqual([]);
    expect(e.settled(2)?.type).toBe("done");
    expect(e.frames(2).map((f) => f.index)).toEqual([2, 0, 1]);
  });

  it("previews at full size, the latest preview only", async () => {
    const e = engine();
    await e.send({ type: "source", source: 1, frames: [gradient(1600, 400)] });
    const older = e.send({ type: "preview", id: 1, settings: PALETTE });
    const newer = e.send({ type: "preview", id: 2, settings: PALETTE });
    await Promise.all([older, newer]);
    expect(e.settled(1)?.type).toBe("cancelled");
    const [{ pixels }] = e.frames(2);
    // The result itself: a smaller stand-in looked like another effect.
    expect(pixels.width).toBe(1600);
    expect(pixels.height).toBe(400);
    const { data } = renderPixels(gradient(1600, 400), PALETTE, {
      dither: true,
    }).pixels;
    // Not toEqual, which takes seconds over this many.
    expect(pixels.data.every((value, i) => value === data[i])).toBe(true);
  });

  it("doesn't let a preview stop a render, or the other way around", async () => {
    const e = engine();
    await e.send({ type: "source", source: 1, frames: [gradient(64, 64)] });
    await Promise.all([
      e.send({ type: "render", id: 1, settings: PALETTE, order: [0] }),
      e.send({ type: "preview", id: 2, settings: DEFAULT_SETTINGS }),
    ]);
    expect(e.settled(1)?.type).toBe("done");
    expect(e.settled(2)?.type).toBe("done");
    // A preview is exactly the render.
    expect(e.frames(2)[0].pixels.data).toEqual(
      renderPixels(gradient(64, 64), DEFAULT_SETTINGS, { dither: true }).pixels
        .data,
    );
  });

  it("saves a PNG of the frame on screen, rendered or kept", async () => {
    const source = gradient(30, 20);
    const expected = await (
      await encodePng(renderPixels(source, PALETTE, { dither: true }).pixels, 2)
    ).arrayBuffer();
    const e = engine();
    await e.send({ type: "source", source: 1, frames: copy([source]) });
    // Nothing rendered yet: it renders the frame to save it.
    await e.send({
      type: "export-png",
      id: 1,
      settings: PALETTE,
      frame: 0,
      factor: 2,
    });
    await e.send({ type: "render", id: 2, settings: PALETTE, order: [0] });
    await e.send({
      type: "export-png",
      id: 3,
      settings: PALETTE,
      frame: 0,
      factor: 2,
    });
    for (const id of [1, 3]) {
      const response = e.settled(id);
      expect(response?.type).toBe("exported");
      if (response?.type !== "exported") return;
      expect(await response.blob.arrayBuffer()).toEqual(expected);
    }
  });

  it("saves the characters of an ASCII render as text", async () => {
    const source = gradient(30, 16);
    const settings: EditorSettings = {
      ...DEFAULT_SETTINGS,
      algorithm: "ascii",
    };
    const e = engine();
    await e.send({ type: "source", source: 1, frames: copy([source]) });
    await e.send({ type: "export-text", id: 1, settings, frame: 0 });
    const response = e.settled(1);
    expect(response?.type).toBe("exported");
    if (response?.type !== "exported") return;
    expect(response.blob.type).toBe("text/plain;charset=utf-8");
    expect(await response.blob.text()).toBe(renderText(source, settings));
    // A look without characters has no text to save.
    await e.send({
      type: "export-text",
      id: 2,
      settings: DEFAULT_SETTINGS,
      frame: 0,
    });
    expect(e.settled(2)?.type).toBe("error");
  });

  it("counts the inks a frame's plates export writes a file for", async () => {
    // Two frames, each using some of PICO-8's colors.
    const gray = createPixels(24, 24);
    for (let i = 0; i < gray.data.length; i++) {
      gray.data[i] = i % 4 === 3 ? 255 : (i >> 4) % 256;
    }
    const settings: EditorSettings = {
      ...DEFAULT_SETTINGS,
      color: { ...DEFAULT_SETTINGS.color, mode: "palette", palette: "pico8" },
    };
    const e = engine();
    const frames = [gray, gradient(24, 24)];
    await e.send({ type: "source", source: 1, frames: copy(frames) });
    const counts: number[] = [];
    let id = 0;
    for (const frame of [0, 1]) {
      for (const paperless of [false, true]) {
        await e.send({
          type: "plate-inks",
          id: ++id,
          settings,
          frame,
          paperless,
        });
        const counted = e.settled(id);
        const inks = counted?.type === "inks" ? counted.inks : [];
        await e.send({
          type: "export-plates",
          id: ++id,
          settings,
          frame,
          factor: 1,
          options: { name: "x", files: "svg", colors: "ink", paperless },
        });
        const exported = e.settled(id);
        const zip =
          exported?.type === "exported" ? await exported.blob.text() : "";
        const files = new Set(zip.match(/x-\d+-[0-9a-f]{6}\.svg/g));
        expect([...files].map((name) => name.slice(-10, -4))).toEqual(inks);
        counts.push(inks.length);
      }
    }
    // Fewer than the palette has, by a count of each frame's own.
    expect(Math.min(...counts)).toBeGreaterThan(0);
    expect(Math.max(...counts)).toBeLessThan(15);
    expect(counts[0]).not.toBe(counts[2]);
  });

  it.each([
    ["a preset", PALETTE],
    ["From image", EXTRACTED],
  ])("saves the GIF the frames make, with progress: %s", async (_, look) => {
    const frames = [gradient(16, 16), gradient(16, 16, 60)];
    const palette = resolveAnimationPalette(frames, look);
    const expected = encodeAnimation(
      frames.map(
        (frame) => renderPixels(frame, look, { dither: true, palette }).pixels,
      ),
      [100, 200],
      0,
      3,
    );
    const e = engine();
    await e.send({ type: "source", source: 1, frames: copy(frames) });
    await e.send({
      type: "export-gif",
      id: 1,
      settings: look,
      delays: [100, 200],
      loop: 0,
      factor: 3,
    });
    const encoded = e.settled(1);
    expect(encoded?.type).toBe("encoded");
    if (encoded?.type !== "encoded") return;
    expect(encoded.bytes).toEqual(expected);
    const progress = e.responses.flatMap((r) =>
      r.type === "progress" ? [r.done / r.total] : [],
    );
    expect(progress.at(-1)).toBe(1);
    expect(progress).toEqual([...progress].sort((a, b) => a - b));
  });

  it("reports a failure as an error for that request", async () => {
    const e = engine();
    await e.send({ type: "render", id: 1, settings: PALETTE, order: [0] });
    expect(e.settled(1)).toMatchObject({
      type: "error",
      message: "No source image",
      error: { kind: "other" },
    });
    await e.send({ type: "source", source: 1, frames: [gradient(4, 4)] });
    await e.send({
      type: "export-gif",
      id: 2,
      settings: PALETTE,
      delays: [10],
      loop: 0,
      factor: 1,
    });
    expect(e.settled(2)).toMatchObject({
      type: "error",
      message: "No animation",
    });
  });

  it("brings a replaced image back by its id, until it's dropped", async () => {
    const first = gradient(20, 20);
    const second = gradient(30, 10, 50);
    const e = engine();
    await e.send({ type: "source", source: 1, frames: copy([first]) });
    await e.send({ type: "source", source: 2, frames: copy([second]) });
    await e.send({ type: "source", source: 1 });
    await e.send({ type: "render", id: 1, settings: PALETTE, order: [0] });
    expect(e.frames(1)[0].pixels.data).toEqual(
      renderPixels(first, PALETTE, { dither: true }).pixels.data,
    );
    await e.send({ type: "drop", source: 2 });
    await e.send({ type: "source", source: 2 });
    await e.send({ type: "render", id: 2, settings: PALETTE, order: [0] });
    expect(e.settled(2)).toMatchObject({
      type: "error",
      message: "No source image",
    });
    // Dropping the image on screen leaves nothing to render.
    await e.send({ type: "source", source: 1 });
    await e.send({ type: "drop", source: 1 });
    await e.send({ type: "render", id: 3, settings: PALETTE, order: [0] });
    expect(e.settled(3)).toMatchObject({ type: "error" });
  });

  it("renders a part of the image, every frame, and keeps all of it", async () => {
    const source = [gradient(20, 12), gradient(20, 12, 90)];
    const crop = {
      turns: 1,
      mirrored: true,
      x: 2,
      y: 3,
      width: 8,
      height: 11,
    };
    const e = engine();
    await e.send({ type: "source", source: 1, frames: copy(source), crop });
    await e.send({ type: "render", id: 1, settings: EXTRACTED, order: [1, 0] });
    const parts = source.map((frame) => cropPixels(frame, crop));
    // The palette of the animation is its parts', too.
    const palette = resolveAnimationPalette(parts, EXTRACTED);
    const options = { dither: true, palette };
    expect(e.frames(1)).toEqual(
      [1, 0].map((index) => ({
        index,
        pixels: renderPixels(parts[index], EXTRACTED, options).pixels,
      })),
    );
    expect(e.frames(1)[0].pixels).toMatchObject({ width: 8, height: 11 });

    // Another part, then all of it: from what is kept.
    const other = { ...crop, turns: 0, mirrored: false, y: 0 };
    await e.send({ type: "source", source: 1, crop: other });
    await e.send({ type: "render", id: 2, settings: PALETTE, order: [0] });
    expect(e.frames(2)[0].pixels).toEqual(
      renderPixels(cropPixels(source[0], other), PALETTE, { dither: true })
        .pixels,
    );
    await e.send({ type: "source", source: 1 });
    await e.send({ type: "render", id: 3, settings: PALETTE, order: [0] });
    expect(e.frames(3)[0].pixels).toEqual(
      renderPixels(source[0], PALETTE, { dither: true }).pixels,
    );
  });

  it("forgets the old image when a new one arrives", async () => {
    const e = engine();
    await e.send({ type: "source", source: 1, frames: [gradient(20, 20)] });
    await e.send({ type: "source", source: 0, frames: [] });
    await e.send({ type: "render", id: 1, settings: PALETTE, order: [0] });
    expect(e.settled(1)).toMatchObject({ type: "error" });
  });
});
