import { describe, expect, it, vi } from "vitest";
import { EDITOR } from "@/i18n/en/editor";
import { EDITOR as EDITOR_PT_BR } from "@/i18n/pt-br/editor";
import {
  decodeSize,
  ImageLoadError,
  loadErrorMessage,
  MAX_IMAGE_SIZE,
  sameShape,
  SUPPORTED_FORMAT_NAMES,
  SUPPORTED_FORMATS_SHORT,
  SUPPORTED_IMAGE_TYPES,
} from "../load-image";

describe("supported formats", () => {
  it("names every accepted image type, in order", () => {
    expect(
      SUPPORTED_FORMAT_NAMES.map((name) => `image/${name.toLowerCase()}`),
    ).toEqual([...SUPPORTED_IMAGE_TYPES]);
  });

  it("reads as a compact readout", () => {
    expect(SUPPORTED_FORMATS_SHORT).toBe(
      "PNG · JPEG · WebP · GIF · AVIF · BMP",
    );
  });
});

describe("decoding large images", () => {
  it("decodes straight at the working size, the proportions kept", () => {
    // A 48 MP phone photo, either way up.
    expect(decodeSize({ width: 8064, height: 6048 })).toEqual({
      width: MAX_IMAGE_SIZE,
      height: 1500,
    });
    expect(decodeSize({ width: 6048, height: 8064 })).toEqual({
      width: 1500,
      height: MAX_IMAGE_SIZE,
    });
    // A panorama keeps at least one pixel of height.
    expect(decodeSize({ width: 100_000, height: 20 })).toEqual({
      width: MAX_IMAGE_SIZE,
      height: 1,
    });
  });

  it("leaves images that fit alone", () => {
    expect(decodeSize({ width: MAX_IMAGE_SIZE, height: 1200 })).toBeNull();
    expect(decodeSize({ width: 640, height: 480 })).toBeNull();
  });

  it("tells a resized image from one turned the other way", () => {
    const shown = { width: 6048, height: 8064 };
    expect(sameShape({ width: 1500, height: 2000 }, shown)).toBe(true);
    // Resized before being turned: smaller, still the right shape.
    expect(sameShape({ width: 1125, height: 1500 }, shown)).toBe(true);
    // The rounding of a resize.
    expect(sameShape({ width: 1501, height: 2001 }, shown)).toBe(true);
    // Turned the other way, as when the browser ignores the orientation.
    expect(sameShape({ width: 2000, height: 1500 }, shown)).toBe(false);
    expect(sameShape({ width: 8064, height: 6048 }, shown)).toBe(false);
  });

  it("says what to do when the device can't hold one", () => {
    const size = { width: 30000, height: 8000 };
    expect(EDITOR.problems.tooLarge("pano.jpg", size, 4000)).toBe(
      "“pano.jpg” is too large to open on this device (30,000 × 8,000 pixels). Reduce it to 4,000 pixels on its longest side and try again.",
    );
    expect(EDITOR_PT_BR.problems.tooLarge("pano.jpg", size, 4000)).toBe(
      "“pano.jpg” é grande demais para abrir neste dispositivo (30.000 × 8.000 pixels). Reduza para 4.000 pixels no lado maior e tente de novo.",
    );
  });
});

describe("an image that can't be opened", () => {
  it("says why in the page's language", () => {
    const error = new ImageLoadError((t) => t.svg("logo.svg"));
    expect(
      [EDITOR, EDITOR_PT_BR].map(({ problems }) =>
        loadErrorMessage(error, problems, problems.other),
      ),
    ).toEqual([
      "SVG files aren’t supported. Export “logo.svg” as PNG and try again.",
      "Arquivos SVG não são aceitos. Exporte “logo.svg” como PNG e tente de novo.",
    ]);
  });

  it("names every format the editor opens", () => {
    const { notAnImage } = EDITOR.problems;
    expect(notAnImage("notes.txt", SUPPORTED_FORMAT_NAMES)).toBe(
      "“notes.txt” is not an image. Choose a PNG, JPEG, WebP, GIF, AVIF or BMP file.",
    );
  });

  it("falls back to what was being done, and logs an error it didn't expect", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new TypeError("Failed to fetch");
    const { problems } = EDITOR;
    expect(loadErrorMessage(error, problems, problems.sample)).toBe(
      "Couldn’t load the sample image. Check your connection and try again.",
    );
    expect(log).toHaveBeenCalledWith(error);
    log.mockRestore();
  });
});
