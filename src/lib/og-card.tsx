import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { Focus } from "@/components/crisp-picture";
import { BRAND_COLORS as C, MARK_CELLS } from "@/lib/brand";
import { encodePng } from "@/lib/editor/png";
import { readPng } from "@/lib/read-png";

/**
 * The site's social cards: the page's own picture down one side, at a whole
 * scale and cut by the edges, and its title beside it. (The editor's card
 * is og-image.tsx.)
 */

export const CARD_SIZE = { width: 1200, height: 630 };

export type CardPicture = {
  /** A PNG in public, and its size. */
  src: string;
  width: number;
  height: number;
  /** The part a crop keeps. */
  focus?: Focus;
};

const PADDING = 64;
/** The picture's side, at most. */
const SIDE = 640;
/** The strip of its colors, under it. */
const STRIP = 30;

/** Static instances of the site's font (next/og can't read variable ones). */
const fonts = Promise.all(
  (
    [
      ["Geist-Medium.ttf", 500],
      ["Geist-Bold.ttf", 700],
    ] as const
  ).map(async ([file, weight]) => ({
    name: "Geist",
    data: await readFile(join(process.cwd(), "src/assets/fonts", file)),
    weight,
    style: "normal" as const,
  })),
);

/** Where a view of `view` starts along `length` (see Focus). */
const from = (length: number, view: number, focus = 0.5) =>
  Math.round((length - view) * focus);

type Box = { x: number; y: number; width: number; height: number };

/** The smallest whole scale at which a picture covers a box. */
export const coverScale = (
  picture: Pick<CardPicture, "width" | "height">,
  box: Pick<Box, "width" | "height">,
) =>
  Math.ceil(
    Math.max(box.width / picture.width, box.height / picture.height) - 1e-6,
  );

/**
 * Pictures laid out on one sheet, each cropped to its box at a whole scale,
 * as a PNG the card shows 1:1: its renderer smooths what it scales itself.
 */
export async function layOut(
  size: { width: number; height: number },
  pictures: readonly (CardPicture & { box: Box; scale?: number })[],
) {
  const sheet = new Uint8ClampedArray(size.width * size.height * 4);
  await Promise.all(
    pictures.map(async ({ src, focus, box, scale }) => {
      const { width, height, data } = readPng(
        await readFile(join(process.cwd(), "public", src)),
      );
      const by = scale ?? coverScale({ width, height }, box);
      const left = from(width, box.width / by, focus?.x);
      const top = from(height, box.height / by, focus?.y);
      for (let y = 0; y < box.height; y++) {
        const row = (top + Math.floor(y / by)) * width;
        for (let x = 0; x < box.width; x++) {
          const at = (row + left + Math.floor(x / by)) * 4;
          const to = ((box.y + y) * size.width + box.x + x) * 4;
          for (let n = 0; n < 4; n++) sheet[to + n] = data[at + n];
        }
      }
    }),
  );
  const png = await encodePng({ ...size, data: sheet });
  const bytes = Buffer.from(await png.arrayBuffer());
  return `data:image/png;base64,${bytes.toString("base64")}`;
}

/** The mark and the name, as in the site's bar. */
export function CardLogo() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div
        style={{ display: "flex", width: 32, height: 32, position: "relative" }}
      >
        {MARK_CELLS.map(([x, y]) => (
          <div
            key={`${x}-${y}`}
            style={{
              position: "absolute",
              left: x * 8,
              top: y * 8,
              width: 8,
              height: 8,
              background: C.fg,
            }}
          />
        ))}
      </div>
      <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: -0.8 }}>
        PixelSynth
      </div>
    </div>
  );
}

/**
 * The size a title is set in: as large as its longest word fits the column
 * (Geist Bold, tightly tracked, takes up to 0.6 em a character), and
 * smaller for a long one, which would run out of height.
 */
function titleSize(title: string, column: number) {
  const longest = Math.max(...title.split(" ").map((word) => word.length));
  const largest = title.length > 34 ? 64 : title.length > 22 ? 76 : 88;
  return Math.floor(Math.min(largest, column / (longest * 0.6)));
}

/** A card of anything, in the site's fonts. */
export async function card(children: React.ReactElement) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: C.surface,
        color: C.fg,
        fontFamily: "Geist",
      }}
    >
      {children}
    </div>,
    { ...CARD_SIZE, fonts: await fonts },
  );
}

/** A title on the left and pictures, or one with its colors, on the right. */
export async function renderCard({
  title,
  text,
  pictures,
  colors,
}: {
  title: string;
  text: string;
  /** One, or a sheet of an even number, in two rows. */
  pictures: readonly CardPicture[];
  colors?: readonly string[];
}) {
  const height = CARD_SIZE.height - (colors ? STRIP : 0);
  const [first] = pictures;
  const single = pictures.length === 1;
  const columns = pictures.length / 2;
  // Whole pixels for every column.
  const width = single
    ? Math.min(SIDE, first.width * Math.ceil(height / first.height))
    : Math.floor(SIDE / columns) * columns;
  const boxes = single
    ? [{ x: 0, y: 0, width, height }]
    : pictures.map((_, n) => ({
        x: (n % columns) * (width / columns),
        y: Math.floor(n / columns) * (height / 2),
        width: width / columns,
        height: height / 2,
      }));
  const src = await layOut(
    { width, height },
    pictures.map((picture, n) => ({ ...picture, box: boxes[n] })),
  );
  const column = CARD_SIZE.width - width - PADDING - 48;
  const size = titleSize(title, column);

  return card(
    <>
      <div
        style={{
          width: CARD_SIZE.width - width,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: `56px 48px 56px ${PADDING}px`,
        }}
      >
        <CardLogo />
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              fontSize: size,
              fontWeight: 700,
              lineHeight: 1,
              letterSpacing: -size * 0.045,
              textWrap: "balance",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: 26,
              fontWeight: 500,
              lineHeight: 1.4,
              color: C.fgMuted,
              textWrap: "balance",
            }}
          >
            {text}
          </div>
        </div>
      </div>
      <div style={{ width, display: "flex", flexDirection: "column" }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={src} width={width} height={height} />
        {colors && (
          <div style={{ display: "flex", height: STRIP }}>
            {colors.map((color, index) => (
              <div
                key={`${color}-${index}`}
                style={{ flex: 1, background: color }}
              />
            ))}
          </div>
        )}
      </div>
    </>,
  );
}
