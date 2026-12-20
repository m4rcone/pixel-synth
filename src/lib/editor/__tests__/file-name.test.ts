import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, type EditorSettings } from "../settings";
import {
  exportFileName,
  fileStem,
  platesPrefix,
  typedFileName,
} from "../file-name";

describe("fileStem", () => {
  it.each([
    ["Beach Photo (2).JPG", "beach-photo-2"],
    ["synthwave-sunset.png", "synthwave-sunset"],
    ["IMG_2041.HEIC", "img-2041"],
    ["Café São João.webp", "cafe-sao-joao"],
    ["写真 1.png", "写真-1"],
    // Marks that spell the word stay, composed.
    ["नमस्ते.png", "नमस्ते"],
    ["ぶどう.png", "ぶどう"],
    ["パーティー.png", "パーティー"],
    ["ภาพถ่าย.jpg", "ภาพถ่าย"],
    ["사진.png", "사진"],
    ["Ελλάδα.png", "ελλαδα"],
    ["v1.2 final.png", "v1-2-final"],
    ["v1.2 final", "v1-2-final"],
    ["archive.tar.gz", "archive-tar"],
    ["no-extension", "no-extension"],
    [".png", "pixelsynth"],
    ["", "pixelsynth"],
    ["!!!.gif", "pixelsynth"],
  ])("%s → %s", (name, stem) => {
    expect(fileStem(name)).toBe(stem);
  });

  it("keeps long names short, without a trailing hyphen", () => {
    const stem = fileStem(`${"a".repeat(47)} b c d.png`);
    expect(stem).toBe("a".repeat(47));
    expect(fileStem(`${"word ".repeat(30)}.png`).length).toBeLessThanOrEqual(
      48,
    );
  });
});

describe("typedFileName", () => {
  it("keeps the name as typed and adds the extension", () => {
    expect(typedFileName("My Art 2", "png")).toBe("My Art 2.png");
    expect(typedFileName("ぶどう", "gif")).toBe("ぶどう.gif");
  });

  it("drops what file systems refuse", () => {
    expect(typedFileName('a/b:c*d?"e"<f>|g', "png")).toBe("a-b-c-d-e-f-g.png");
    expect(typedFileName("  ..hidden. ", "png")).toBe("hidden.png");
  });

  it("doesn't double a typed extension", () => {
    expect(typedFileName("sunset.PNG", "png")).toBe("sunset.png");
    expect(typedFileName("sunset.png", "gif")).toBe("sunset.png.gif");
  });

  it("gives null when nothing usable is left", () => {
    expect(typedFileName("", "png")).toBeNull();
    expect(typedFileName(" . . ", "png")).toBeNull();
    expect(typedFileName(".png", "png")).toBeNull();
  });

  it("keeps long names short", () => {
    expect(typedFileName("a".repeat(300), "png")).toBe(
      `${"a".repeat(120)}.png`,
    );
  });
});

describe("exportFileName", () => {
  const settings = (color: Partial<EditorSettings["color"]>) => ({
    ...DEFAULT_SETTINGS,
    color: { ...DEFAULT_SETTINGS.color, ...color },
  });

  it("names the source, the look and the enlargement", () => {
    expect(
      exportFileName("Holiday.jpg", settings({ mode: "mono" }), 1, "png"),
    ).toBe("holiday-floyd-steinberg.png");
    expect(
      exportFileName(
        "Holiday.jpg",
        settings({ mode: "palette", palette: "gameboy" }),
        4,
        "png",
      ),
    ).toBe("holiday-floyd-steinberg-gameboy-4x.png");
    expect(
      exportFileName(
        "loop.gif",
        { ...settings({ mode: "cmyk" }), algorithm: "halftone" },
        2,
        "gif",
      ),
    ).toBe("loop-halftone-cmyk-2x.gif");
  });

  it("says what a file holds when its extension doesn't", () => {
    const name = exportFileName(
      "Holiday.jpg",
      settings({ mode: "cmyk" }),
      4,
      "zip",
      "plates",
    );
    expect(name).toBe("holiday-floyd-steinberg-cmyk-4x-plates.zip");
    // The plates inside are named after the ZIP, without that word.
    expect(platesPrefix(name)).toBe("holiday-floyd-steinberg-cmyk-4x");
    expect(platesPrefix("My poster.zip")).toBe("My poster");
    expect(platesPrefix("-plates.zip")).toBe("plate");
  });
});
