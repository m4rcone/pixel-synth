import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { focusRing } from "@/components/ui/link-styles";
import { getAlgorithm } from "@/lib/algorithms";
import { PRESETS, presetSettings } from "@/lib/editor/presets";
import { DEFAULT_SETTINGS } from "@/lib/editor/settings";
import { getPalettePreset } from "@/lib/palettes";
import {
  HERO_LOOKS,
  HERO_PHOTO,
  HERO_SIZE,
  heroLook,
  type HeroLookId,
} from "@/lib/samples";
import { cn } from "@/lib/utils";

/** The looks phones show, with the photo: three slices in all. */
const PHONE_LOOKS: readonly HeroLookId[] = ["game-boy", "cmyk-print"];

type Slice = {
  name: string;
  detail: string;
  src: string;
  width: number;
  height: number;
  href: string;
  dithered: boolean;
  phone: boolean;
};

/** A look's name, and its method and colors, like "Bayer 4×4 · 4 colors". */
function lookLabel(id: HeroLookId) {
  const look = PRESETS.find((preset) => preset.id === id)!;
  const { algorithm, color } = presetSettings(look, DEFAULT_SETTINGS, null);
  const colors =
    color.mode === "cmyk"
      ? "CMYK"
      : color.mode === "palette"
        ? `${getPalettePreset(color.palette)?.colors.length} colors`
        : "2 colors";
  return {
    name: look.name,
    detail: `${getAlgorithm(algorithm)?.shortName} · ${colors}`,
  };
}

const SLICES: Slice[] = [
  {
    name: "Original",
    detail: "Millions of colors",
    ...HERO_PHOTO,
    href: "/editor?sample=1",
    dithered: false,
    phone: true,
  },
  ...HERO_LOOKS.map(({ id, scale }) => ({
    ...lookLabel(id),
    src: heroLook(id),
    width: Math.round(HERO_SIZE.width * scale),
    height: Math.round(HERO_SIZE.height * scale),
    href: `/editor?sample=1&preset=${id}`,
    dithered: true,
    phone: PHONE_LOOKS.includes(id),
  })),
];

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * One photo across the page, each slice of it in another of the editor's
 * looks: the photo itself, then five curated looks, enlarged without
 * smoothing. Each slice opens its look in the editor, on the sample.
 */
export function HeroStrip() {
  let phoneIndex = 0;
  return (
    <section aria-label="One image, six looks" className="border-line border-y">
      <ul className="grid grid-cols-3 md:grid-cols-6">
        {SLICES.map((slice, index) => {
          const place = {
            "--slice-sm": slice.phone ? phoneIndex++ : 0,
            "--slice-md": index,
          } as CSSProperties;
          return (
            <li
              key={slice.src}
              className={cn(
                "group border-line relative min-w-0 border-r last:border-r-0",
                !slice.phone && "max-md:hidden",
              )}
            >
              <div className="bg-well relative h-75 overflow-hidden md:h-110 lg:h-150">
                {/* As wide as the strip: the photo comes resized for it, the
                    looks keep their own pixels. */}
                <Image
                  src={slice.src}
                  alt=""
                  width={slice.width}
                  height={slice.height}
                  sizes={slice.dithered ? undefined : "100vw"}
                  unoptimized={slice.dithered}
                  preload={index === 0}
                  style={place}
                  className={cn(
                    "strip-slice absolute inset-y-0 left-0 h-full object-cover",
                    slice.dithered && "pixelated",
                  )}
                />
              </div>
              <div className="border-line flex flex-col gap-1 border-t px-3 py-3 sm:px-4">
                <span className="text-readout text-fg-subtle">
                  {pad(index + 1)}
                </span>
                {/* Stretched over the whole slice. */}
                <Link
                  href={slice.href}
                  className={cn(
                    "text-label group-hover:text-fg-strong truncate after:absolute after:inset-0",
                    focusRing,
                  )}
                >
                  {slice.name}
                  <span className="sr-only">
                    , {slice.detail}: open this look in the editor
                  </span>
                </Link>
                <span aria-hidden="true" className="text-readout text-fg-muted">
                  {slice.detail}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
