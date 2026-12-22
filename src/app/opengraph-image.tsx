import { CARD_SIZE, card, CardLogo, layOut } from "@/lib/og-card";
import { STAGE_LOOKS } from "@/lib/stage";

/** The band of pictures across the top. */
const BAND = { width: CARD_SIZE.width, height: 384 };

export const alt =
  "A whale crossing a full moon, drawn five ways side by side: in riso inks, halftone dots, engraved lines, ASCII characters and pixels";
export const size = CARD_SIZE;
export const contentType = "image/png";

/** The home's stage at a glance: one picture, each slice in another look. */
export default async function OpengraphImage() {
  const width = BAND.width / STAGE_LOOKS.length;
  const src = await layOut(
    BAND,
    STAGE_LOOKS.map(({ id }, n) => {
      // The pixels are at a half of the others' size.
      const half = id === "pixels" ? 2 : 1;
      const scale = 2 * half;
      const picture = { width: 1280 / half, height: 288 / half };
      const view = width / scale;
      const left = (picture.width - BAND.width / scale) / 2 + n * view;
      return {
        src: `/stage/${id}.png`,
        ...picture,
        scale,
        // Its own slice of the same view: the sky, down to the horizon.
        focus: { x: left / (picture.width - view), y: 0 },
        box: { x: n * width, y: 0, width, height: BAND.height },
      };
    }),
  );
  return card(
    <div style={{ display: "flex", flexDirection: "column" }}>
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <img src={src} width={BAND.width} height={BAND.height} />
      <div
        style={{
          width: CARD_SIZE.width,
          height: CARD_SIZE.height - BAND.height,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          padding: "44px 64px 52px",
        }}
      >
        <div
          style={{
            width: 780,
            fontSize: 72,
            fontWeight: 700,
            lineHeight: 1,
            letterSpacing: -3.2,
          }}
        >
          Dither, halftone and pixel art, online
        </div>
        <CardLogo />
      </div>
    </div>,
  );
}
