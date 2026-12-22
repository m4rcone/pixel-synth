import Link from "next/link";
import { focusRing, textLink } from "@/components/ui/link-styles";
import { ALGORITHMS } from "@/lib/algorithms";
import { EDITOR_SHOT_WORK, EDITOR_SHOTS } from "@/lib/editor-shot";
import { PALETTE_PRESETS } from "@/lib/palettes";
import { cn } from "@/lib/utils";
import { pictureUrl } from "@/lib/picture-url";
import { getWork } from "@/lib/works";

/** The panel's sections, top to bottom, and what each holds. */
const SECTIONS = [
  {
    name: "Looks",
    text: "Pixel art, Game Boy and Newsprint to start from, each at its own resolution. Two more spots keep looks of your own.",
  },
  {
    name: "Dither",
    text: `${ALGORITHMS.length} algorithms. Go down the list with the mouse or the arrow keys and each one shows on your photo before you pick it. The one you pick brings its own controls: dot shape, screen size and angle, characters, how much error it passes on.`,
  },
  {
    name: "Adjust",
    text: "Contrast, brightness and gamma, then a fold with black and white points, saturation, sharpen, noise, blur, edges and invert.",
  },
  {
    name: "Color",
    text: `1-bit with up to three dot colors, ${PALETTE_PRESETS.length} palettes or your own, CMYK or RGB. From there you can slip the inks out of register, or knock one color out to leave it transparent.`,
  },
  {
    name: "Size",
    text: "How many pixels the image is dithered at. Also a tile that repeats without a seam, and the width it prints at.",
  },
] as const;

const { desktop, phone } = EDITOR_SHOTS;

/** The editor itself, and what its one panel holds. */
export function EditorTour() {
  const work = getWork(EDITOR_SHOT_WORK)!;
  return (
    <div className="flex flex-col gap-10 lg:gap-16">
      <Link
        href={`/editor?work=${work.slug}`}
        className={cn("block rounded-xl", focusRing)}
      >
        <picture>
          <source
            media="(max-width: 47.99rem)"
            srcSet={pictureUrl(phone.src)}
            width={phone.width}
            height={phone.height}
          />
          <source
            srcSet={`${pictureUrl(desktop.src)} ${desktop.width}w, ${pictureUrl(desktop.src2x)} ${desktop.width * 2}w`}
            sizes="(min-width: 90rem) 80rem, 90vw"
          />
          {}
          <img
            src={pictureUrl(desktop.src)}
            alt={`The editor with ${work.title} open as a red halftone. Its panel lists Looks, Dither, Adjust, Color and Size.`}
            width={desktop.width}
            height={desktop.height}
            loading="lazy"
            decoding="async"
            className="border-line h-auto w-full rounded-xl border"
          />
        </picture>
      </Link>
      <div>
        <dl className="border-line border-b">
          {SECTIONS.map(({ name, text }) => (
            <div
              key={name}
              className="border-line grid gap-x-6 gap-y-1.5 border-t py-5 lg:grid-cols-12 lg:py-6"
            >
              <dt className="font-display text-heading lg:col-span-3">
                {name}
              </dt>
              <dd className="text-body text-fg-muted max-w-3xl lg:col-span-9">
                {text}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-body text-fg-muted mt-8 max-w-3xl">
          <span className="pointer-coarse:hidden">
            Hold Space to see the original.{" "}
          </span>
          Every change can be undone, the image can be cropped or turned at any
          point, and Share copies a link that opens{" "}
          <Link href="/editor" className={textLink}>
            the editor
          </Link>{" "}
          with your settings, ready for someone else’s image.
        </p>
      </div>
    </div>
  );
}
