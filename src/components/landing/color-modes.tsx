import type { CSSProperties } from "react";
import Image from "next/image";
import { SwatchStrip } from "@/components/landing/swatch-strip";
import { getAlgorithm } from "@/lib/algorithms";
import { INKS, LIGHTS } from "@/lib/editor/inks";
import { DEFAULT_SETTINGS } from "@/lib/editor/settings";
import {
  getPalettePreset,
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  PALETTE_PRESETS,
} from "@/lib/palettes";
import {
  INSTRUMENT_WORK,
  instrumentProcess,
  instrumentVariant,
  VARIANT_ALGORITHMS,
  VARIANT_PALETTES,
  VARIANT_SIZE,
} from "@/lib/samples";
import { getWorkGuide } from "@/lib/work-guides";
import { getWork } from "@/lib/works";

/** The palette the palette mode is shown in. */
const SHOWN_PALETTE = "pico8";

const algorithm = getAlgorithm(VARIANT_ALGORITHMS[0]);
const preset = getPalettePreset(SHOWN_PALETTE);
const subject = `${getWork(INSTRUMENT_WORK)?.title}, ${getWorkGuide(INSTRUMENT_WORK)?.by}, dithered with ${algorithm?.name}`;

/**
 * The editor's four color modes, in its own order and names: the
 * instrument's picture through one algorithm in each, over the colors the
 * mode works with.
 */
const MODES: {
  name: string;
  src: string;
  alt: string;
  /** What the mode works with, and what it calls them. */
  colors: readonly string[];
  unit: string;
  text: string;
}[] = [
  {
    name: "1-bit",
    src: instrumentVariant(VARIANT_ALGORITHMS[0], VARIANT_PALETTES[0]),
    alt: `${subject} in 1-bit black and white`,
    colors: [
      DEFAULT_SETTINGS.background ?? "#000000",
      DEFAULT_SETTINGS.tones.highlights.color,
    ],
    unit: "colors",
    text: "Every pixel is on or off. Give the dots any color, up to three by tone, over a background of your own or none at all.",
  },
  {
    name: "Palette",
    src: instrumentVariant(VARIANT_ALGORITHMS[0], SHOWN_PALETTE),
    alt: `${subject} in the ${preset?.name} palette`,
    colors: preset?.colors ?? [],
    unit: "colors",
    text: `Dithers straight to a fixed set of colors: one of ${PALETTE_PRESETS.length} presets, ${MIN_PALETTE_COLORS} to ${MAX_PALETTE_COLORS} taken from your image, or a list of your own.`,
  },
  {
    name: "CMYK",
    src: instrumentProcess("cmyk"),
    alt: `${subject} in CMYK: cyan, magenta, yellow and black dots on white`,
    colors: INKS.map((ink) => ink.color),
    unit: "inks",
    text: "Cyan, magenta, yellow and black, each dithered on its own and overprinted on white. Through a halftone, every ink’s screen turns to its classic angle.",
  },
  {
    name: "RGB",
    src: instrumentProcess("rgb"),
    alt: `${subject} in RGB: red, green and blue dots on black`,
    colors: LIGHTS.map((light) => light.color),
    unit: "lights",
    text: "Red, green and blue lights, each dithered on its own and added up on black, the way a screen makes its colors: eight in all.",
  },
];

export function ColorModes() {
  return (
    <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
      {MODES.map((mode) => (
        <li
          key={mode.name}
          data-reveal
          data-reveal-group="modes"
          className="flex flex-col gap-4"
        >
          <div className="bg-well">
            {/* A window on the picture at a whole scale: every mode shows
                the same pixels of it. */}
            <div className="@container relative aspect-3/2 overflow-hidden">
              <Image
                src={mode.src}
                alt={mode.alt}
                width={VARIANT_SIZE.width}
                height={VARIANT_SIZE.height}
                unoptimized
                className="crisp-cover"
                style={
                  {
                    "--crisp-width": `${VARIANT_SIZE.width}px`,
                    "--crisp-max": `${VARIANT_SIZE.width * 2}px`,
                  } as CSSProperties
                }
              />
            </div>
            <SwatchStrip colors={mode.colors} />
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-display text-heading">{mode.name}</h3>
              <span className="text-readout text-fg-muted">
                {mode.colors.length} {mode.unit}
              </span>
            </div>
            <p className="text-fg-muted text-sm leading-relaxed">{mode.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
