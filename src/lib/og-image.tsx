import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { PREVIEW_SIZE } from "@/lib/algorithms";
import { BRAND_COLORS as C, MARK_CELLS } from "@/lib/brand";

export const OG_SIZE = { width: 1200, height: 630 };

const PADDING = 64;
/** Image bounds, inside the selection outline. */
const IMAGE_BOX = 460;
const IMAGE_MAX_HEIGHT = 360;
const GAP = 56;
/** Width of the text column. */
const COLUMN = OG_SIZE.width - PADDING * 2 - GAP - IMAGE_BOX;

/** Static instances of the site's fonts (next/og can't read variable ones). */
const fonts = Promise.all(
  [
    ["Mona Sans", "MonaSans-Medium.ttf", 500],
    ["Mona Sans", "MonaSans-Bold.ttf", 700],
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
 * wraps at spaces. Mona Sans Bold averages about 0.56 em per character.
 */
function titleSize(lines: string[]) {
  const runs = lines.length > 1 ? lines : lines[0].split(" ");
  const widest = Math.max(...runs.map((run) => run.length));
  return Math.max(36, Math.min(68, Math.floor(COLUMN / (widest * 0.56))));
}

/**
 * Shared 1200×630 social card in the Contact Sheet identity: the top bar as
 * a sheet over the board; eyebrow, title and subtitle on the left; on the
 * right a dithered image, outlined as the selected frame, with its caption.
 */
export async function renderOgImage({
  eyebrow,
  title,
  subtitle,
  image,
  imageSize = { width: PREVIEW_SIZE, height: PREVIEW_SIZE },
  caption,
}: {
  eyebrow: string;
  /** Lines of the title; a single line wraps at spaces. */
  title: string | string[];
  subtitle: string;
  /** Path under /public of a preview image. */
  image: string;
  /** Intrinsic size of `image` (default: an algorithm specimen). */
  imageSize?: { width: number; height: number };
  /** Caption under the image, e.g. "Atkinson · 1-bit". */
  caption: string;
}) {
  const [src, fontData] = await Promise.all([publicDataUrl(image), fonts]);
  const lines = Array.isArray(title) ? title : [title];
  const fit = Math.min(
    IMAGE_BOX / imageSize.width,
    IMAGE_MAX_HEIGHT / imageSize.height,
  );
  const drawn = {
    width: Math.round(imageSize.width * fit),
    height: Math.round(imageSize.height * fit),
  };
  const titlePx = titleSize(lines);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: C.board,
        color: C.fg,
        fontFamily: "Mona Sans",
        padding: `28px ${PADDING - 24}px ${PADDING - 8}px`,
      }}
    >
      {/* The top bar: a sheet laid over the board, as on the site. */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: 72,
          padding: "0 28px",
          borderRadius: 16,
          background: C.sheet,
          color: C.ink,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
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
                  background: C.ink,
                }}
              />
            ))}
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.5 }}>
            PixelSynth
          </div>
        </div>
        <div style={{ fontSize: 20, fontWeight: 500, color: C.inkMuted }}>
          Runs in your browser · nothing uploaded
        </div>
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          gap: GAP,
          padding: "16px 24px 0",
        }}
      >
        <div
          style={{
            width: COLUMN,
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 700, color: C.accent }}>
            {eyebrow}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: titlePx,
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: -titlePx * 0.025,
              color: C.fgStrong,
            }}
          >
            {lines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 500,
              lineHeight: 1.45,
              color: C.fgMuted,
            }}
          >
            {subtitle}
          </div>
        </div>

        {/* The image on the neutral well, outlined as the selected frame. */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              display: "flex",
              padding: 6,
              borderRadius: 6,
              border: `3px solid ${C.accent}`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img
              src={src}
              width={drawn.width}
              height={drawn.height}
              style={{ background: C.well, imageRendering: "pixelated" }}
            />
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 14,
              paddingLeft: 9,
              fontSize: 20,
            }}
          >
            <div style={{ fontWeight: 700, color: C.accent }}>A</div>
            <div style={{ fontFamily: "Geist Mono", color: C.fgMuted }}>
              {caption}
            </div>
          </div>
        </div>
      </div>
    </div>,
    { ...OG_SIZE, fonts: fontData },
  );
}
