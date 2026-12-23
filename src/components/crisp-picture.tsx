import type { CSSProperties } from "react";
import { EagerImage } from "@/components/eager-image";
import { pictureUrl } from "@/lib/picture-url";
import { cn } from "@/lib/utils";

/**
 * Which part a crop keeps, as fractions of what it cuts off: 0 is the left
 * or top edge, 1 the right or bottom one, and the middle by default.
 */
export type Focus = { x?: number; y?: number };

/** The crisp utilities' variables for a picture of this size. */
export function crispFill(
  { width, height }: { width: number; height: number },
  { x, y }: Focus = {},
) {
  return {
    "--crisp-width": `${width}px`,
    "--crisp-height": `${height}px`,
    "--crisp-ratio": width / height,
    "--crisp-x": x,
    "--crisp-y": y,
  } as CSSProperties;
}

/** Wider than a phone's column: there it shrinks, smoothly. */
const PHONE_COLUMN = 343;

/**
 * A dithered picture at a whole scale, so that every pixel is the same size.
 * It fills the box `className` gives it, cropped around `focus`, or with
 * `whole` shows all of it, at up to that scale, as wide as there is room.
 */
export function CrispPicture({
  src,
  width,
  height,
  alt,
  focus,
  whole,
  rendering = width > PHONE_COLUMN
    ? "pixelated max-lg:image-smooth"
    : "pixelated",
  fine = false,
  double = false,
  eager = false,
  className,
  children,
}: {
  src: string;
  width: number;
  height: number;
  alt: string;
  focus?: Focus;
  /** The largest scale to show it at, uncropped. */
  whole?: number;
  /** How a whole one is drawn, by the room its column leaves it. */
  rendering?: string;
  /** Large dots, which a phone can draw at half their size. */
  fine?: boolean;
  /** At twice its size at least, from lg: for a look at the dots. */
  double?: boolean;
  /** For a picture in the first screen. */
  eager?: boolean;
  className?: string;
  /** Drawn over the picture. */
  children?: React.ReactNode;
}) {
  const image = {
    src: pictureUrl(src),
    alt,
    width,
    height,
    decoding: "async",
    className: whole
      ? cn("crisp-whole", rendering)
      : cn("crisp-fill", fine && "crisp-fine", double && "crisp-double"),
    style: {
      ...crispFill({ width, height }, focus),
      ...(whole && ({ "--crisp-max": `${width * whole}px` } as object)),
    },
  } as const;

  return (
    <div
      className={cn(
        "bg-well relative overflow-hidden",
        whole ? "@container flex justify-center" : "@container-size",
        className,
      )}
    >
      {eager ? (
        <EagerImage {...image} />
      ) : (
        // A palette PNG, smaller than anything the image optimizer returns.
        // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
        <img {...image} loading="lazy" />
      )}
      {children}
    </div>
  );
}
