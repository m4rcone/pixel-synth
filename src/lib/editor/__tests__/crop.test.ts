import { describe, expect, it } from "vitest";
import {
  cropOrigin,
  cropPixels,
  turnedSize,
  turnMatrix,
  type Crop,
} from "../crop";
import {
  fitRatio,
  flipCrop,
  isWhole,
  MIN_CROP,
  moveCrop,
  RATIOS,
  ratioOf,
  resizeCrop,
  turnCrop,
  turnedRatio,
  wholeImage,
  type Handle,
} from "../crop-frame";
import { createPixels, type Pixels } from "../pixels";

/** An image as rows of letters, a pixel each, and back. */
function picture(...rows: string[]): Pixels {
  const pixels = createPixels(rows[0].length, rows.length);
  [...rows.join("")].forEach((letter, i) => {
    // Any four bytes: a pixel is moved whole, its alpha too.
    const code = letter.charCodeAt(0);
    pixels.data.set([code, code + 1, code + 2, code + 3], i * 4);
  });
  return pixels;
}
function read({ data, width, height }: Pixels) {
  return Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const [r, g, b, a] = data.subarray((y * width + x) * 4);
      expect([g, b, a]).toEqual([r + 1, r + 2, r + 3]);
      return String.fromCharCode(r);
    }).join(""),
  );
}

/** The same turns on rows of letters, done the plain way. */
const clockwise = (rows: string[]) =>
  [...rows[0]].map((_, x) =>
    rows
      .map((row) => row[x])
      .reverse()
      .join(""),
  );
const mirror = (rows: string[]) =>
  rows.map((row) => [...row].reverse().join(""));
const cut = (rows: string[], { x, y, width, height }: Crop) =>
  rows.slice(y, y + height).map((row) => row.slice(x, x + width));

const ROWS = ["abcde", "fghij", "klmno"];
const SIZE = { width: 5, height: 3 };

/** Random whole numbers from 0 to `below` - 1, the same on every run. */
function numbers(seed: number) {
  return (below: number) => {
    seed = (seed * 1103515245 + 12345) % 2 ** 31;
    return Math.floor((seed / 2 ** 31) * below);
  };
}
const pickCrop = (pick: (below: number) => number, size: typeof SIZE): Crop => {
  const turns = pick(4);
  const turned = turnedSize(size, turns);
  const x = pick(turned.width);
  const y = pick(turned.height);
  return {
    turns,
    mirrored: pick(2) === 1,
    x,
    y,
    width: 1 + pick(turned.width - x),
    height: 1 + pick(turned.height - y),
  };
};

describe("a crop's pixels", () => {
  it.each([
    [0, false, ["abc", "def"]],
    [1, false, ["da", "eb", "fc"]],
    [2, false, ["fed", "cba"]],
    [3, false, ["cf", "be", "ad"]],
    [0, true, ["cba", "fed"]],
    [1, true, ["fc", "eb", "da"]],
    [2, true, ["def", "abc"]],
    [3, true, ["ad", "be", "cf"]],
  ])("turned %i times, mirrored: %s", (turns, mirrored, expected) => {
    const image = picture("abc", "def");
    const crop = { x: 0, y: 0, turns, mirrored, ...turnedSize(image, turns) };
    expect(read(cropPixels(image, crop))).toEqual(expected);
  });

  it("are the part of the image as turned, and never the image itself", () => {
    const image = picture(...ROWS);
    const crop = { turns: 1, mirrored: false, x: 1, y: 2, width: 2, height: 2 };
    // Turned: kfa, lgb, mhc, nid, oje.
    expect(read(cropPixels(image, crop))).toEqual(["hc", "id"]);
    expect(read(image)).toEqual(ROWS);

    const pick = numbers(7);
    for (let i = 0; i < 300; i++) {
      const crop = pickCrop(pick, SIZE);
      let turned = crop.mirrored ? mirror(ROWS) : ROWS;
      for (let n = 0; n < crop.turns; n++) turned = clockwise(turned);
      expect(read(cropPixels(image, crop))).toEqual(cut(turned, crop));
    }
  });

  it("come from where the canvas draws them from", () => {
    const pick = numbers(11);
    for (let i = 0; i < 300; i++) {
      const crop = pickCrop(pick, SIZE);
      const [a, b, c, d, e, f] = turnMatrix(crop, SIZE);
      const from = cropOrigin(crop, SIZE);
      expect(from.x).toBeGreaterThanOrEqual(0);
      expect(from.y).toBeGreaterThanOrEqual(0);
      expect(from.x + from.width).toBeLessThanOrEqual(SIZE.width);
      expect(from.y + from.height).toBeLessThanOrEqual(SIZE.height);
      // Its two far corners land on the crop's.
      const corners = [
        [from.x, from.y],
        [from.x + from.width, from.y + from.height],
      ].map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]);
      const along = (axis: number) => corners.map((corner) => corner[axis]);
      expect(Math.min(...along(0))).toBe(crop.x);
      expect(Math.max(...along(0))).toBe(crop.x + crop.width);
      expect(Math.min(...along(1))).toBe(crop.y);
      expect(Math.max(...along(1))).toBe(crop.y + crop.height);
    }
  });
});

describe("the crop tool's frame", () => {
  it("turns and mirrors with the image: the same part stays in it", () => {
    const image = picture(...ROWS);
    const pick = numbers(3);
    for (let i = 0; i < 300; i++) {
      const crop = pickCrop(pick, SIZE);
      const rows = read(cropPixels(image, crop));
      const after = (next: Crop) => read(cropPixels(image, next));
      expect(after(turnCrop(crop, SIZE, true))).toEqual(clockwise(rows));
      expect(after(turnCrop(crop, SIZE, false))).toEqual(
        clockwise(clockwise(clockwise(rows))),
      );
      expect(after(flipCrop(crop, SIZE, true))).toEqual(mirror(rows));
      expect(after(flipCrop(crop, SIZE, false))).toEqual([...rows].reverse());
      // There and back.
      expect(turnCrop(turnCrop(crop, SIZE, true), SIZE, false)).toEqual(crop);
      expect(flipCrop(flipCrop(crop, SIZE, true), SIZE, true)).toEqual(crop);
      expect(flipCrop(flipCrop(crop, SIZE, false), SIZE, false)).toEqual(crop);
    }
  });

  it("knows the whole image, however it got back to it", () => {
    const whole = wholeImage(SIZE);
    expect(isWhole(whole, SIZE)).toBe(true);
    let crop = whole;
    for (let i = 0; i < 4; i++) {
      crop = turnCrop(crop, SIZE, true);
      expect(isWhole(crop, SIZE)).toBe(i === 3);
    }
    // Upside down in a mirror and turned halfway: left to right in one.
    crop = turnCrop(
      turnCrop(flipCrop(whole, SIZE, false), SIZE, true),
      SIZE,
      true,
    );
    expect(crop).toEqual(flipCrop(whole, SIZE, true));
    expect(isWhole(crop, SIZE)).toBe(false);
    expect(isWhole({ ...whole, x: 1, width: 4 }, SIZE)).toBe(false);
  });

  const PHOTO = { width: 2000, height: 1500 };
  const frame: Crop = {
    turns: 0,
    mirrored: false,
    x: 500,
    y: 300,
    width: 800,
    height: 600,
  };
  const at = ({ x, y, width, height }: Crop) => [x, y, width, height];

  it("moves by whole pixels, up to the edges", () => {
    expect(at(moveCrop(frame, PHOTO, 10.4, -20.6))).toEqual([
      510, 279, 800, 600,
    ]);
    expect(at(moveCrop(frame, PHOTO, -9999, 9999))).toEqual([0, 900, 800, 600]);
    // Standing, the photo is 1500 wide and 2000 tall.
    const standing = { ...frame, turns: 1 };
    expect(at(moveCrop(standing, PHOTO, 9999, 9999))).toEqual([
      700, 1400, 800, 600,
    ]);
  });

  it("follows a side or a corner, the opposite one staying", () => {
    const drag = (x: Handle["x"], y: Handle["y"], dx: number, dy: number) =>
      at(resizeCrop(frame, PHOTO, { x, y }, [dx, dy], null));
    expect(drag(1, 1, 100, 50)).toEqual([500, 300, 900, 650]);
    expect(drag(-1, -1, 100, 50)).toEqual([600, 350, 700, 550]);
    expect(drag(1, 0, 100, 50)).toEqual([500, 300, 900, 600]);
    expect(drag(0, -1, 100, -50)).toEqual([500, 250, 800, 650]);
    // Up to the edges, and down to a least side.
    expect(drag(1, 1, 9999, 9999)).toEqual([500, 300, 1500, 1200]);
    expect(drag(-1, -1, -9999, -9999)).toEqual([0, 0, 1300, 900]);
    expect(drag(1, 1, -9999, -9999)).toEqual([500, 300, MIN_CROP, MIN_CROP]);
    expect(drag(-1, -1, 9999, 9999)).toEqual([
      1300 - MIN_CROP,
      900 - MIN_CROP,
      MIN_CROP,
      MIN_CROP,
    ]);
  });

  it("keeps the proportions asked for", () => {
    const drag = (x: Handle["x"], y: Handle["y"], dx: number, dy: number) =>
      at(resizeCrop(frame, PHOTO, { x, y }, [dx, dy], 4 / 3));
    // Along the diagonal, a corner goes where the pointer does.
    expect(drag(1, 1, 400, 300)).toEqual([500, 300, 1200, 900]);
    expect(drag(-1, -1, -400, -300)).toEqual([100, 0, 1200, 900]);
    expect(drag(1, 1, -400, -300)).toEqual([500, 300, 400, 300]);
    // Across it, the frame neither grows nor shrinks.
    expect(drag(1, 1, 300, -400)).toEqual(at(frame));
    // A side takes the two beside it along, evenly, up to an edge.
    expect(drag(1, 0, 400, 0)).toEqual([500, 150, 1200, 900]);
    expect(drag(0, 1, 0, 300)).toEqual([300, 300, 1200, 900]);
    expect(drag(1, 0, 9999, 0)).toEqual([500, 38, 1500, 1125]);
    // The first edge met stops both sides.
    expect(drag(1, 1, 9999, 9999)).toEqual([500, 300, 1500, 1125]);
    expect(drag(-1, -1, 9999, 9999)).toEqual([1289, 892, 11, 8]);
  });

  it("leaves alone what a drag doesn't touch, however short", () => {
    // Made with the keyboard, shorter than a pointer may leave a side.
    const thin = { ...frame, width: 100, height: 400 };
    const drag = (
      [x, y]: [Handle["x"], Handle["y"]],
      by: [number, number],
      ratio: number | null = null,
    ) => at(resizeCrop(thin, PHOTO, { x, y }, by, ratio, 210));
    expect(drag([0, 1], [0, 10])).toEqual([500, 300, 100, 410]);
    expect(drag([0, -1], [0, 10])).toEqual([500, 310, 100, 390]);
    // The short side itself: longer as it is dragged, never shorter.
    expect(drag([1, 0], [10, 0])).toEqual([500, 300, 110, 400]);
    expect(drag([1, 1], [-10, -300])).toEqual([500, 300, 100, 210]);
    expect(drag([1, 0], [0, 0], 1 / 4)).toEqual([500, 300, 100, 400]);
    expect(drag([1, 1], [-50, -200], 1 / 4)).toEqual([500, 300, 100, 400]);
  });

  it("takes the largest frame of each proportion, where it was", () => {
    const fit = (ratio: number, crop = frame) =>
      at(fitRatio(crop, PHOTO, ratio));
    expect(fit(1)).toEqual([150, 0, 1500, 1500]);
    expect(fit(16 / 9)).toEqual([0, 38, 2000, 1125]);
    expect(fit(9 / 16)).toEqual([478, 0, 844, 1500]);
    expect(fit(4 / 3)).toEqual([0, 0, 2000, 1500]);
    expect(fit(1, { ...frame, turns: 1 })).toEqual([0, 0, 1500, 1500]);
    // By the edges, as near as they let it.
    expect(fit(1, { ...frame, x: 1200 })).toEqual([500, 0, 1500, 1500]);
  });

  it("names the proportions, and turns them with the frame", () => {
    expect(ratioOf("free", frame, PHOTO)).toBeNull();
    expect(ratioOf("original", frame, PHOTO)).toBeCloseTo(4 / 3);
    expect(ratioOf("original", { ...frame, turns: 3 }, PHOTO)).toBeCloseTo(
      0.75,
    );
    expect(ratioOf("16:9", frame, PHOTO)).toBeCloseTo(16 / 9);
    expect(ratioOf("9:16", frame, PHOTO)).toBeCloseTo(9 / 16);
    expect(RATIOS.map(turnedRatio)).toEqual([
      "free",
      "original",
      "1:1",
      "3:4",
      "2:3",
      "9:16",
      "4:3",
      "3:2",
      "16:9",
    ]);
  });

  it("stays whole pixels inside the image, whatever is done to it", () => {
    const pick = numbers(19);
    for (const size of [PHOTO, SIZE, { width: 1, height: 1 }]) {
      let crop = wholeImage(size);
      for (let i = 0; i < 4000; i++) {
        const far = () => (pick(4001) - 2000) / 3;
        const ratio = [null, 1, 4 / 3, 9 / 16][pick(4)];
        const side = () => (pick(3) - 1) as Handle["x"];
        const steps = [
          () => turnCrop(crop, size, pick(2) === 1),
          () => flipCrop(crop, size, pick(2) === 1),
          () => moveCrop(crop, size, far(), far()),
          () => fitRatio(crop, size, ratio ?? 2),
          () =>
            resizeCrop(
              crop,
              size,
              { x: side(), y: side() },
              [far(), far()],
              ratio,
              1 + pick(40),
            ),
        ];
        crop = steps[pick(steps.length)]();
        const turned = turnedSize(size, crop.turns);
        const seen = at(crop);
        expect(seen.every(Number.isInteger), `${seen}`).toBe(true);
        expect(Math.min(crop.x, crop.y), `${seen}`).toBeGreaterThanOrEqual(0);
        expect(Math.min(crop.width, crop.height)).toBeGreaterThanOrEqual(1);
        expect(crop.x + crop.width).toBeLessThanOrEqual(turned.width);
        expect(crop.y + crop.height).toBeLessThanOrEqual(turned.height);
      }
    }
  });
});
