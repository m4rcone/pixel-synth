import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { PREVIEW_SIZE } from "@/lib/algorithms";
import { BRAND_COLORS as C, MARK_CELLS } from "@/lib/brand";

export const OG_SIZE = { width: 1200, height: 630 };

const PADDING = 64;
const BAR_HEIGHT = 88;
const GAP = 64;
/** The caption's font size, in Geist Mono. */
const CAPTION_PX = 20;

/** Static instances of the site's fonts (next/og can't read variable ones). */
const fonts = Promise.all(
  [
    ["Geist", "Geist-Medium.ttf", 500],
    ["Geist", "Geist-Bold.ttf", 700],
    ["Geist Mono", "GeistMono-Regular.ttf", 400],
  ].map(async ([name, file, weight]) => ({
    name: name as string,
    data: await readFile(
      join(process.cwd(), "src/assets/fonts", file as string),
    ),
    weight: weight as 400 | 500 | 700,
    style: "normal" as const,
  })),
);

async function publicDataUrl(path: string) {
  const file = await readFile(join(process.cwd(), "public", path));
  return `data:image/png;base64,${file.toString("base64")}`;
}

/**
 * Size the title so its widest unbreakable run fits the column: each line
 * when the title comes in explicit lines, otherwise each word, since it
 * wraps at spaces. Geist Bold at the display tracking averages about
 * 0.56 em per character.
 */
function titleSize(lines: string[], column: number) {
  const runs = lines.length > 1 ? lines : lines[0].split(" ");
  const widest = Math.max(...runs.map((run) => run.length));
  return Math.max(44, Math.min(84, Math.floor(column / (widest * 0.56))));
}

/**
 * Shared 1200×630 social card in the 1-bit gallery: the site's top bar over
 * a hairline; the page's eyebrow, title and subtitle on the left; on the
 * right a dithered image at actual size (never scaled, so its pixels stay
 * whole), labeled like a print on a gallery wall.
 */
export async function renderOgImage({
  eyebrow,
  title,
  subtitle,
  image,
  imageSize = { width: PREVIEW_SIZE, height: PREVIEW_SIZE },
  colors,
  caption,
}: {
  /** The page's eyebrow, e.g. "Error diffusion · 1976". */
  eyebrow: string;
  /** Lines of the title; a single line wraps at spaces. */
  title: string | string[];
  subtitle: string;
  /** Path under /public of a preview image, at most 480×400. */
  image: string;
  /** Intrinsic size of `image` (default: an algorithm specimen). */
  imageSize?: { width: number; height: number };
  /** A palette's colors, as a strip under the image (as on its card). */
  colors?: readonly string[];
  /** Caption under the image, e.g. "Atkinson · 1-bit". */
  caption: string;
}) {
  const [src, fontData] = await Promise.all([publicDataUrl(image), fonts]);
  const lines = Array.isArray(title) ? title : [title];
  // The image's side is as wide as the image or its caption, whichever is
  // wider (Geist Mono's glyphs are 0.6em wide), so a long caption under a
  // narrow image stays inside the margin.
  const captionWidth = Math.ceil([...caption].length * CAPTION_PX * 0.6);
  const aside = Math.max(imageSize.width, captionWidth);
  const column = OG_SIZE.width - PADDING * 2 - GAP - aside;
  const titlePx = titleSize(lines, column);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: C.surface,
        color: C.fg,
        fontFamily: "Geist",
      }}
    >
      {/* The top bar, as on every page. */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: BAR_HEIGHT,
          padding: `0 ${PADDING}px`,
          borderBottom: `1px solid ${C.line}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              display: "flex",
              width: 28,
              height: 28,
              position: "relative",
            }}
          >
            {MARK_CELLS.map(([x, y]) => (
              <div
                key={`${x}-${y}`}
                style={{
                  position: "absolute",
                  left: x * 7,
                  top: y * 7,
                  width: 7,
                  height: 7,
                  background: C.fg,
                }}
              />
            ))}
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.6 }}>
            PixelSynth
          </div>
        </div>
        <div
          style={{ fontFamily: "Geist Mono", fontSize: 20, color: C.fgMuted }}
        >
          Runs in your browser · nothing is uploaded
        </div>
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: `0 ${PADDING}px`,
        }}
      >
        <div
          style={{
            width: column,
            display: "flex",
            flexDirection: "column",
            gap: 28,
          }}
        >
          <div
            style={{
              fontFamily: "Geist Mono",
              fontSize: 20,
              letterSpacing: 1.2,
              textTransform: "uppercase",
              color: C.fgMuted,
            }}
          >
            {eyebrow}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: titlePx,
              fontWeight: 700,
              lineHeight: 1,
              letterSpacing: -titlePx * 0.045,
              color: C.fg,
            }}
          >
            {lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
          <div
            style={{
              fontSize: 26,
              fontWeight: 500,
              lineHeight: 1.45,
              color: C.fgMuted,
            }}
          >
            {subtitle}
          </div>
        </div>

        {/* The image at actual size, its palette flush under it. */}
        <div
          style={{
            width: aside,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignSelf: "flex-start",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img
              src={src}
              width={imageSize.width}
              height={imageSize.height}
              style={{ background: C.sunken }}
            />
            {colors && (
              <div style={{ display: "flex", height: 14 }}>
                {colors.map((color, index) => (
                  <div
                    key={`${color}-${index}`}
                    style={{ flex: 1, background: color }}
                  />
                ))}
              </div>
            )}
          </div>
          <div
            style={{
              fontFamily: "Geist Mono",
              fontSize: CAPTION_PX,
              color: C.fgMuted,
            }}
          >
            {caption}
          </div>
        </div>
      </div>
    </div>,
    { ...OG_SIZE, fonts: fontData },
  );
}
