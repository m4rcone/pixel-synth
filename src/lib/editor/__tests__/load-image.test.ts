import { describe, expect, it } from "vitest";
import {
  decodeSize,
  MAX_IMAGE_SIZE,
  sameShape,
  SUPPORTED_FORMAT_NAMES,
  SUPPORTED_FORMATS_SHORT,
  SUPPORTED_IMAGE_TYPES,
  tooLargeMessage,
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
    expect(tooLargeMessage("pano.jpg", { width: 30000, height: 8000 })).toBe(
      "“pano.jpg” is too large to open on this device (30,000 × 8,000 pixels). Reduce it to 4,000 pixels on its longest side and try again.",
    );
  });
});
