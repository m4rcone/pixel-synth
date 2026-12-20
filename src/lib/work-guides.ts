/**
 * The gallery's copy: each work's credit, source, license, a few lines on
 * what its recipe does, and the recipe as the editor's controls read it.
 * The recipes themselves live in works.ts; a unit test checks that each
 * spec names the work's algorithm and its size.
 */

import { siteConfig } from "@/lib/site";
import type { Work } from "@/lib/works";

export type WorkGuide = {
  /** Who made the picture, and when. */
  by: string;
  /** The collection's own title, where the work goes by a shorter one. */
  fullTitle?: string;
  /** Where the original comes from, with its record there. */
  source: { name: string; href: string };
  license: "CC0" | "Public domain";
  blurb: string;
  /** Algorithm, Color, Resolution, Frames (animations) and Adjust. */
  spec: { label: string; value: string }[];
};

const met = (id: number) => ({
  name: `The Met, ${id}`,
  href: `https://www.metmuseum.org/art/collection/search/${id}`,
});

const nasa = (id: string) => ({
  name: `NASA Image Library, ${id}`,
  href: `https://images.nasa.gov/details/${id}`,
});

const commons = (file: string, via?: string) => ({
  name: via ? `${via}, via Wikimedia Commons` : "Wikimedia Commons",
  href: `https://commons.wikimedia.org/wiki/File:${file}`,
});

const spec = (
  algorithm: string,
  color: string,
  resolution: string,
  adjust = "None",
  frames?: string,
) => [
  { label: "Algorithm", value: algorithm },
  { label: "Color", value: color },
  { label: "Resolution", value: resolution },
  ...(frames ? [{ label: "Frames", value: frames }] : []),
  { label: "Adjust", value: adjust },
];

export const WORK_GUIDES: Record<string, WorkGuide> = {
  "free-flight": {
    by: "NASA, 1984",
    source: nasa("s84-27017"),
    license: "Public domain",
    blurb:
      "Two inks, like a record sleeve: navy prints the dark of space and the suit stays bare orange paper. Bruce McCandless II on the first untethered spacewalk, 1984.",
    spec: spec(
      "Halftone, round dots, 9 px at 45°",
      "1-bit, navy ink on orange paper",
      "595 × 600, the image’s own",
      "Contrast +25",
    ),
  },
  antinoos: {
    by: "Roman marble, ca. 130–138",
    fullTitle: "Marble portrait head of Antinoos",
    source: met(256530),
    license: "CC0",
    blurb:
      "Line Screen draws the face with lines alone, lifted where the marble takes the light. Pink on black, cropped to the head.",
    spec: spec(
      "Line Screen, 5 px, lifted by the light",
      "1-bit, pink lines on black",
      "600 × 600, the image’s own",
      "Contrast +35",
    ),
  },
  "stately-saturn": {
    by: "NASA/JPL/Space Science Institute, 2009",
    source: nasa("PIA12513"),
    license: "Public domain",
    blurb:
      "Cassini’s Saturn in one bit through the 8×8 Bayer matrix: the light falls off across the planet in the matrix’s crosshatch, and the rings are a thin line across it.",
    spec: spec(
      "Bayer 8×8",
      "1-bit, white on black",
      "369 × 600, the image’s own",
    ),
  },
  "the-great-wave": {
    by: "Katsushika Hokusai, ca. 1830–32",
    fullTitle:
      "Under the Wave off Kanagawa, also known as The Great Wave, from Thirty-six Views of Mount Fuji",
    source: met(45434),
    license: "CC0",
    blurb:
      "Cyan, magenta, yellow and black, each screened at its own angle and overprinted on white. Up close you see the rosettes; from a step back, the print.",
    spec: spec(
      "Halftone, 8 px rosettes",
      "CMYK, four inks on white",
      "800 × 538, the image’s own",
    ),
  },
  "divan-japonais": {
    by: "Henri de Toulouse-Lautrec, 1892–93",
    source: met(334197),
    license: "CC0",
    blurb:
      "Yliluoma mixes Riso pink, blue and black pixel by pixel, matching each color of the lithograph with the inks it has.",
    spec: spec(
      "Yliluoma",
      "Riso pink & blue, by color",
      "454 × 600, the image’s own",
    ),
  },
  "jane-avril": {
    by: "Henri de Toulouse-Lautrec, 1893",
    source: met(333993),
    license: "CC0",
    blurb:
      "Lautrec’s poster in CGA’s black, cyan, magenta and white, at about the 320 × 200 pixels of an IBM PC’s screen in 1981, through a 4×4 Bayer matrix.",
    spec: spec(
      "Bayer 4×4",
      "CGA cyan/magenta, by color",
      "214 × 300, about 320 × 200",
    ),
  },
  sunflowers: {
    by: "Vincent van Gogh, 1887",
    source: met(436524),
    license: "CC0",
    blurb:
      "No preset palette: the editor takes eight colors from the painting itself, from the blue ground to the dry petals, and Floyd–Steinberg mixes them.",
    spec: spec(
      "Floyd–Steinberg",
      "From image, 8 colors",
      "800 × 565, the image’s own",
    ),
  },
  "wheat-field-with-cypresses": {
    by: "Vincent van Gogh, 1889",
    source: met(436535),
    license: "CC0",
    blurb:
      "The Pixel art look as it ships: PICO-8’s sixteen colors through a 2×2 Bayer matrix at about 128 × 96 pixels, every brushstroke a block.",
    spec: spec("Bayer 2×2", "PICO-8, by color", "125 × 99, about 128 × 96"),
  },
  "cat-at-the-window": {
    by: "Utagawa Hiroshige, 1857",
    fullTitle:
      "Pilgrimage to the Torinomachi Festival across the Ricefields of Asakusa, from One Hundred Famous Views of Edo",
    source: met(36539),
    license: "CC0",
    blurb:
      "Hiroshige’s cat at the window at 91 × 135 pixels in the NES’s colors: small enough for a game, and the cat still reads.",
    spec: spec("Bayer 4×4", "NES, by color", "91 × 135, about 128 × 96"),
  },
  irises: {
    by: "Vincent van Gogh, 1890",
    source: met(436528),
    license: "CC0",
    blurb:
      "Van Gogh’s irises at about the 128 × 128 pixels of PICO-8’s screen, in its sixteen colors through a 4×4 Bayer matrix.",
    spec: spec("Bayer 4×4", "PICO-8, by color", "144 × 114, about 128 × 128"),
  },
  overworld: {
    by: "Drawn in code for PixelSynth",
    source: {
      name: "PixelSynth on GitHub",
      href: `${siteConfig.links.repository}/blob/main/scripts/overworld-scene.mjs`,
    },
    license: "CC0",
    blurb:
      "Drawn in code on a grid of four, so each block lands on one Game Boy pixel: four greens, Bayer 4×4, 160 × 144.",
    spec: spec(
      "Bayer 4×4",
      "Game Boy, by brightness",
      "160 × 144, the Game Boy’s screen",
    ),
  },
  "heart-of-the-andes": {
    by: "Frederic Edwin Church, 1859",
    source: met(10481),
    license: "CC0",
    blurb:
      "Church’s panorama at the Commodore 64’s 320 × 200, in its sixteen colors and ordered dither, like a game’s title screen.",
    spec: spec(
      "Bayer 4×4",
      "Commodore 64, by color",
      "341 × 188, about 320 × 200",
      "Contrast +15 · Saturation 130%",
    ),
  },
  "buzz-aldrin-on-the-moon": {
    by: "NASA · Neil Armstrong, Apollo 11, 1969",
    fullTitle:
      "Astronaut Edwin Aldrin walks on lunar surface near leg of Lunar Module",
    source: nasa("as11-40-5903"),
    license: "Public domain",
    blurb:
      "Apollo 11 at the Game Boy’s 160 × 144, in its four greens. A raised black point darkens the lit ground, so the suit stands out.",
    spec: spec(
      "Bayer 4×4",
      "Game Boy, by brightness",
      "160 × 144, the Game Boy’s screen",
      "Black point 50 · Contrast +25",
    ),
  },
  "frankfort-rose": {
    by: "Pierre-Joseph Redouté, 1817–24",
    fullTitle:
      "‘Empress Josephine’ or Frankfort Rose (Rosa turbinata), from Les Roses",
    source: met(762055),
    license: "CC0",
    blurb:
      "One red ink and no paper: the background stays transparent, ready to print on a tote or lay over other artwork.",
    spec: spec(
      "Stucki",
      "1-bit, red ink on a transparent background",
      "460 × 600, the image’s own",
      "White point 236 · Contrast +20",
    ),
  },
  "willow-bough": {
    by: "William Morris, 1887",
    source: met(384022),
    license: "CC0",
    blurb:
      "Morris’s wallpaper in cyanotype blues, with the even, patternless grain of Void-and-Cluster.",
    spec: spec(
      "Void-and-Cluster",
      "Cyanotype, by brightness",
      "464 × 600, the image’s own",
    ),
  },
  "oriental-poppies": {
    by: "Alphonse Mucha, 1901–02",
    fullTitle: "Documents Décoratifs: Oriental Poppies",
    source: {
      name: "Cleveland Museum of Art, 1969.236",
      href: "https://clevelandart.org/art/1969.236",
    },
    license: "CC0",
    blurb:
      "Mucha’s plate in Riso pink, blue and black, matched by brightness: Floyd–Steinberg spreads the inks across it, and the cream ground turns pink.",
    spec: spec(
      "Floyd–Steinberg",
      "Riso pink & blue, by brightness",
      "423 × 600, the image’s own",
    ),
  },
  "gathering-water-lilies": {
    by: "Peter Henry Emerson, 1886",
    source: met(286671),
    license: "CC0",
    blurb:
      "Emerson’s platinum print in cyanotype blues: Void-and-Cluster’s even grain keeps the water and the reeds soft.",
    spec: spec(
      "Void-and-Cluster",
      "Cyanotype, by brightness",
      "800 × 543, the image’s own",
    ),
  },
  earthrise: {
    by: "NASA · William Anders, Apollo 8, 1968",
    source: nasa("as08-14-2383"),
    license: "Public domain",
    blurb:
      "The Classic Mac look: Atkinson in 1-bit, black on white, at about the 512 × 342 pixels of the first Macintosh.",
    spec: spec(
      "Atkinson",
      "1-bit, black on white",
      "483 × 362, about 512 × 342",
    ),
  },
  "rue-estienne": {
    by: "Charles Marville, 1862–65",
    fullTitle: "Rue Estienne, de la rue Boucher",
    source: met(285698),
    license: "CC0",
    blurb:
      "The Newsprint look: round dots of black ink on paper, the way newspapers came to print photographs a few decades after Marville took this one.",
    spec: spec(
      "Halftone, 6 px at 45°",
      "1-bit, black ink on newsprint",
      "475 × 600, the image’s own",
      "Contrast +20",
    ),
  },
  "nikola-tesla": {
    by: "Napoleon Sarony, ca. 1890",
    source: commons("Tesla_circa_1890.jpeg"),
    license: "Public domain",
    blurb:
      "Each pixel goes black or white, and what it gets wrong is passed on to the pixels still to come: Floyd–Steinberg keeps the grays of the portrait as grain.",
    spec: spec(
      "Floyd–Steinberg",
      "1-bit, white on black",
      "448 × 600, the image’s own",
    ),
  },
  "the-tetons-and-the-snake-river": {
    by: "Ansel Adams, 1942",
    source: commons(
      "Adams_The_Tetons_and_the_Snake_River.jpg",
      "National Archives",
    ),
    license: "Public domain",
    blurb:
      "Adams’s river in one bit: Void-and-Cluster spreads the dots evenly, with no pattern for the eye to catch, so the print’s tones come through.",
    spec: spec(
      "Void-and-Cluster",
      "1-bit, white on black",
      "749 × 600, the image’s own",
    ),
  },
  "horse-in-motion": {
    by: "Eadweard Muybridge, 1887",
    fullTitle: "Animal Locomotion, plate 626: the mare Annie G. galloping",
    source: commons("Muybridge_race_horse_animated.gif"),
    license: "Public domain",
    blurb:
      "Fifteen of Muybridge’s photographs in a loop, in the Game Boy’s four greens. Ordered dither keeps its pattern still from frame to frame, so only the horse moves.",
    spec: spec(
      "Bayer 4×4",
      "Game Boy, by brightness",
      "300 × 200, the GIF’s own",
      "None",
      "15, 0.1 s each",
    ),
  },
  "the-earth-in-a-day": {
    by: "NASA · EPIC camera on DSCOVR, 2026",
    fullTitle: "EPIC natural color images, 15 December 2026",
    source: {
      name: "NASA EPIC, 15 December 2026",
      href: "https://epic.gsfc.nasa.gov/?date=2026-12-15",
    },
    license: "Public domain",
    blurb:
      "Eleven pictures from NASA’s EPIC camera, a million miles out, about two hours apart: a day of the Earth turning, in the NES’s colors.",
    spec: spec(
      "Bayer 4×4",
      "NES, by color",
      "200 × 200, the GIF’s own",
      "None",
      "11, 0.16 s each",
    ),
  },
  "a-couple-waltzing": {
    by: "Eadweard Muybridge, 1893",
    fullTitle: "The zoopraxiscope: a couple waltzing (No. 35)",
    source: commons("Phenakistoscope_3g07690u.jpg", "Library of Congress"),
    license: "Public domain",
    blurb:
      "Muybridge’s zoopraxiscope disc turned one couple at a time: thirteen frames of a waltz, in Riso pink, blue and black.",
    spec: spec(
      "Bayer 4×4",
      "Riso pink & blue, by brightness",
      "220 × 220, the GIF’s own",
      "None",
      "13, 0.09 s each",
    ),
  },
};

export function getWorkGuide(slug: string): WorkGuide | undefined {
  return WORK_GUIDES[slug];
}

/** A work's picture described: title, credit and recipe. */
export function workAlt(work: Work) {
  return `${work.title}, ${WORK_GUIDES[work.slug]?.by}, dithered: ${work.short}`;
}

/** The gallery's sources, by the hosts of the works' source links. */
const COLLECTIONS = {
  met: ["www.metmuseum.org"],
  cleveland: ["clevelandart.org"],
  nasa: ["images.nasa.gov", "epic.gsfc.nasa.gov"],
  commons: ["commons.wikimedia.org"],
  drawn: ["github.com"],
} satisfies Record<string, string[]>;

/** How many works come from each source, for the gallery's copy. */
export function sourceCounts(): Record<keyof typeof COLLECTIONS, number> {
  const hosts = Object.values(WORK_GUIDES).map(
    (guide) => new URL(guide.source.href).hostname,
  );
  const count = (names: string[]) =>
    hosts.filter((host) => names.includes(host)).length;
  return {
    met: count(COLLECTIONS.met),
    cleveland: count(COLLECTIONS.cleveland),
    nasa: count(COLLECTIONS.nasa),
    commons: count(COLLECTIONS.commons),
    drawn: count(COLLECTIONS.drawn),
  };
}

const UNITS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const TENS = [
  "",
  "",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety",
];

/** A count in words, as the gallery's copy spells it: "twenty-three". */
export function spellNumber(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 99) return String(n);
  if (n < 20) return UNITS[n];
  const unit = n % 10;
  return TENS[Math.floor(n / 10)] + (unit ? `-${UNITS[unit]}` : "");
}
