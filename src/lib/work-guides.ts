/**
 * The gallery's copy: what each picture shows, who made it, where it comes
 * from, and what its recipe does. The recipes live in works.ts and read
 * themselves out in the editor's words (recipe.ts). The words are here in
 * English; i18n/pt-br/works.ts has them in Portuguese. Unit tests check that
 * every work has its entry in both and that credits link to their source.
 */

import type { Focus } from "@/components/crisp-picture";
import type { Locale } from "@/i18n/locale";
import { WORK_TITLES as TITLES_PT_BR } from "@/i18n/pt-br/work-titles";
import { WORK_WORDS as WORDS_PT_BR } from "@/i18n/pt-br/works";
import { recipeCaption } from "@/lib/recipe";
import { siteConfig } from "@/lib/site-config";
import { workSettings, type Work } from "@/lib/works";

/** Where a picture, or a model in it, comes from. */
export type SourceSite =
  | "polyHaven"
  | "met"
  | "nasa"
  | "commons"
  | "stocksnap"
  | "rawpixel";

/** A page there. Each language names it: `sources` in i18n's gallery.ts. */
export type Credit = {
  site: SourceSite;
  /** A model's own name, or a picture's number in a collection. */
  name: string;
  href: string;
};

export type WorkGuide = {
  /** Who made the picture, and when. */
  by: string;
  /** The collection's own title, where the work goes by a shorter one. */
  fullTitle?: string;
  /** Where the original, or what it was built from, comes from. */
  sources: Credit[];
  /** The sources' license; none for scenes built without any. */
  license?: "CC0" | "Public domain";
  /** What the picture shows, for people who can't see it. */
  shows: string;
  /** What the recipe does to it, and which control does it. */
  blurb: string;
  /** The part a tight crop of it keeps, for the social cards. */
  focus?: Focus;
};

/** What a language writes of a work: the rest is the same in all of them. */
export type WorkWords = Pick<WorkGuide, "by" | "shows" | "blurb">;

/** A scene built and rendered in 3D for this site. */
const MADE_HERE = `Made for ${siteConfig.name}`;

const model = (name: string, id: string): Credit => ({
  site: "polyHaven",
  name,
  href: `https://polyhaven.com/a/${id}`,
});

const met = (id: number): Credit => ({
  site: "met",
  name: String(id),
  href: `https://www.metmuseum.org/art/collection/search/${id}`,
});

const nasa = (id: string): Credit => ({
  site: "nasa",
  name: id,
  href: `https://images.nasa.gov/details/${id}`,
});

const commons = (file: string): Credit => ({
  site: "commons",
  name: "",
  href: `https://commons.wikimedia.org/wiki/File:${file}`,
});

const stocksnap = (page: string): Credit => ({
  site: "stocksnap",
  name: "",
  href: `https://stocksnap.io/photo/${page}`,
});

const rawpixel = (page: string): Credit => ({
  site: "rawpixel",
  name: "",
  href: `https://www.rawpixel.com/image/${page}`,
});

export const WORK_GUIDES: Record<string, WorkGuide> = {
  kickflip: {
    by: "Photograph by Skitter Photo",
    sources: [stocksnap("skateboard-skater-FJN5J49TZ0")],
    license: "CC0",
    shows: "A skateboarder in the air above a spinning board",
    blurb:
      "One red ink on cream, the cheapest way to print a gig poster. Contrast goes up first, so the jeans and the wall close into solid red and only the concrete keeps its dots.",
  },
  liquid: {
    by: MADE_HERE,
    sources: [],
    shows: "A ring of liquid chrome floating on black",
    blurb:
      "Chrome is all hard reflections, which is what a halftone likes: big dots in the soft parts, clean edges where the light turns. The dot color prints the metal and the background color the dark.",
    focus: { x: 0.07, y: 0.03 },
  },
  boombox: {
    by: MADE_HERE,
    sources: [model("Boombox", "boombox")],
    license: "CC0",
    shows: "A boombox against a wall",
    blurb:
      "Blue on pink at 22.5°. White point is pulled down to 190, so the wall behind drops to small dots and the machine stays heavy.",
  },
  "free-flight": {
    by: "NASA, 1984",
    sources: [nasa("s84-27017")],
    license: "Public domain",
    shows: "An astronaut floating free above the Earth",
    blurb:
      "Two colors, like a record sleeve: navy ink prints the dark of space and the suit stays bare orange paper. Bruce McCandless II on the first untethered spacewalk, 1984.",
    focus: { x: 0.66, y: 0.08 },
  },
  "rearing-horse": {
    by: MADE_HERE,
    sources: [model("Horse Statue 01", "horse_statue_01")],
    license: "CC0",
    shows: "The silhouette of a rearing horse in front of a huge sun",
    blurb:
      "Diamond dots lock into a checkerboard at mid gray, so the sky turns into pattern while the horse and the sun stay flat.",
  },
  "street-rat": {
    by: MADE_HERE,
    sources: [model("Street Rat", "street_rat")],
    license: "CC0",
    shows: "A rat walking across an empty page",
    blurb:
      "The editor’s Newsprint look, with White point lowered until the paper is really empty. That leaves one gray animal and a lot of room for a headline.",
  },
  jellyfish: {
    by: "Photograph by World Wildlife",
    sources: [stocksnap("jellyfish-water-KCUKTUPDC3")],
    license: "CC0",
    shows: "A jellyfish trailing its arms through blue water",
    blurb:
      "RGB is the opposite of ink: red, green and blue dots of light added up on black, like the face of a screen. The water is mostly blue dots, and in the arms all three add up to white.",
  },
  "night-swim": {
    by: MADE_HERE,
    sources: [model("Bronze Whale Statue", "bronze_whale_statue")],
    license: "CC0",
    shows: "A whale swimming through the night sky in front of a full moon",
    blurb:
      "The original is black and white. Match by Brightness hands its tones to riso blue, pink and black, and Floyd–Steinberg blends them the way a drum printer would.",
  },
  "front-row": {
    by: "Photograph by Jesse Darland",
    sources: [stocksnap("people-man-191P2Z8N6I")],
    license: "CC0",
    shows: "A singer bending over the front row of a concert, hands raised",
    blurb:
      "Four inks picked by hand, dark to light. A custom palette matched by brightness works like a gradient map: whatever the photo’s colors were, the show is now violet and pink.",
  },
  gazanias: {
    by: MADE_HERE,
    sources: [model("Flower Gazania", "flower_gazania")],
    license: "CC0",
    shows: "Orange gazania flowers scattered over dark leaves",
    blurb:
      "Four inks, matched by color, so the petals take the orange and the leaves the green. Atkinson drops part of the error, which keeps the dark clean.",
    focus: { x: 0.02, y: 0 },
  },
  stairway: {
    by: MADE_HERE,
    sources: [],
    shows: "Stairs and arches in low sun",
    blurb:
      "Flat walls and long shadows, in four colors. Bayer 8×8 has enough levels to shade a wall smoothly and still show its weave up close.",
    focus: { y: 0.1 },
  },
  "long-distance": {
    by: MADE_HERE,
    sources: [model("Korean Public Payphone 01", "korean_public_payphone_01")],
    license: "CC0",
    shows: "A payphone standing alone in the desert at sunset",
    blurb:
      "The bands in the sky are Bayer 4×4 stepping from one ink to the next. At 320 × 400 you can count the dots between two colors.",
    focus: { y: 0.2 },
  },
  "stately-saturn": {
    by: "NASA/JPL/Space Science Institute, 2009",
    sources: [nasa("PIA12513")],
    license: "Public domain",
    shows: "Half of Saturn in sunlight, its rings a dark line seen edge-on",
    blurb:
      "Cassini’s photograph in five inks, from night blue to cream. Blue Noise scatters the dots with no pattern, so the light falls off across the planet as grain, like on a screen-printed poster.",
  },
  watermelon: {
    by: "Photograph by 煜翔 肖",
    sources: [
      commons(
        "Swan_College_of_Central_South_University_of_Forestry_and_Technology,_Changsha,_China_(Unsplash).jpg",
      ),
    ],
    license: "CC0",
    shows: "A hand holding up a slice of watermelon against a blue sky",
    blurb:
      "Saturation goes up first, so the sky prints as cyan dots on bare paper. Then Misregistration slips the plates 3 px, and thin edges of color show around the rind, as in a cheap comic.",
  },
  "hot-air-balloon": {
    by: "Photograph by Laura Clugston",
    sources: [commons("Hot_air_balloon_on_blue_sky_(Unsplash).jpg")],
    license: "CC0",
    shows: "Yellow, navy, red and green panels of a hot-air balloon",
    blurb:
      "Every panel asks for its own inks. Yellow prints almost alone, red is magenta over yellow, navy takes all four, and the sky is nearly all cyan. Export it as Plates and each file shows a different checkerboard.",
  },
  toucan: {
    by: "Photograph by Nick Karvounis",
    sources: [commons("Toucan_(Unsplash_fr1MCFV4eSk).jpg")],
    license: "CC0",
    shows: "A toucan on a branch, its orange bill in profile",
    blurb:
      "The photo was taken on a gray day. White point at 205 thins that gray down to small cyan dots, and more Saturation leaves the bill in clean yellow, with magenta dots along its lower edge that turn it orange.",
  },
  v8: {
    by: "Photograph by Clem Onojeghuo",
    sources: [commons("Macro_of_vintage_grille_and_headlight_(Unsplash).jpg")],
    license: "CC0",
    shows:
      "The grille and headlight of an orange vintage car with a V8 badge, up close",
    blurb:
      "Orange takes two inks, magenta dots over yellow. Cyan and black only come in for the gaps in the grille and the glass of the headlight.",
    focus: { x: 0.95, y: 0.45 },
  },
  tiger: {
    by: "Photograph by Jessica Weiller",
    sources: [commons("Tiger_fangs_(Unsplash).jpg")],
    license: "CC0",
    shows: "A tiger looking straight at the camera, its mouth half open",
    blurb:
      "Atkinson passes on only three quarters of the error, so the stripes go solid black, the whites stay clean and the grays keep their grain. It is the dither the first Macintosh was known for.",
    focus: { x: 0.3, y: 0.45 },
  },
  parked: {
    by: MADE_HERE,
    sources: [
      model("Covered Car", "covered_car"),
      model("Street Lamp 01", "street_lamp_01"),
    ],
    license: "CC0",
    shows: "A car under a cover, in the light of a street lamp",
    blurb:
      "Fog is hard in one bit, because every worm and band shows. Ostromoukhov changes its weights with the gray level, and the light falls off evenly.",
    focus: { x: 0.68, y: 0.82 },
  },
  ridges: {
    by: MADE_HERE,
    sources: [],
    shows: "Mountain ridges fading into mist under a pale sun",
    blurb:
      "Blue noise spreads its dots with no grid and no direction, so each layer of mist reads as plain gray. Near-black on warm paper, as a print would be.",
  },
  endgame: {
    by: MADE_HERE,
    sources: [model("Chess Set", "chess_set")],
    license: "CC0",
    shows: "Chess pieces close up, out of focus toward the back",
    blurb:
      "One red on near-black. The blur of the lens becomes a gradient of dots, and Two-Row Sierra keeps the edges of the front pieces sharp.",
  },
  blueprint: {
    by: "Photograph by Osman Rana",
    sources: [commons("Black_and_white_facade_(Unsplash).jpg")],
    license: "CC0",
    shows: "A concrete tower seen from its foot, white on blue",
    blurb:
      "Still one bit per pixel. Dots and Background take any two colors, white and blue here, and Contrast goes up until the sky closes into flat ink and only the concrete keeps its grain.",
    focus: { y: 0 },
  },
  "small-wave": {
    by: "Photograph by Wyncliffe",
    sources: [stocksnap("surfer-wave-BERTTCAEL3")],
    license: "CC0",
    shows: "A surfer balancing on a small breaking wave",
    blurb:
      "Black on white with Contrast up a little. The water is busy enough that the dither disappears into it, and the surfer stays a clean shape.",
  },
  "nikola-tesla": {
    by: "Napoleon Sarony, ca. 1890",
    sources: [commons("Tesla_circa_1890.jpeg")],
    license: "Public domain",
    shows: "A portrait of Nikola Tesla",
    blurb:
      "Each pixel goes black or white, and what it gets wrong is passed on to the pixels still to come: Floyd–Steinberg keeps the grays of the portrait as grain.",
  },
  ameyoko: {
    by: "Photograph from the rawpixel collection",
    fullTitle: "Ameyokocho entrance, Ueno, Tokyo",
    sources: [rawpixel("11193367/photo-image-person-lights-road")],
    license: "CC0",
    shows: "The neon arch of Ameyoko market in Tokyo, at night",
    blurb:
      "Sixteen colors, picked for games, on a street with every color there is. Yliluoma finds the pair of palette colors that mixes closest to each pixel, so the signs keep their hues.",
    focus: { y: 0.1 },
  },
  "mount-fuji": {
    by: "Photograph by JJ Ying",
    sources: [commons("JJ_Ying_2017_(Unsplash).jpg")],
    license: "CC0",
    shows: "Mount Fuji, white with snow, framed by cherry blossoms",
    blurb:
      "NES colors at 320 × 240. Saturation at 0.60 takes the blossoms to the palette’s pinks instead of its grays, and Bayer 4×4 steps the sky from one blue to the next.",
    focus: { x: 0.8, y: 1 },
  },
  "house-cat": {
    by: MADE_HERE,
    sources: [
      model("Concrete Cat Statue", "concrete_cat_statue"),
      model("Quiver Tree 02", "quiver_tree_02"),
    ],
    license: "CC0",
    shows: "A cat statue the size of a building, in the desert",
    blurb:
      "240 × 135, the shape of a video and the resolution of a game. PICO-8 colors on Bayer 4×4.",
  },
  "back-street": {
    by: "Photograph from the rawpixel collection",
    fullTitle: "Night backstreet, Tokyo",
    sources: [rawpixel("11189413/night-backstreet-tokyo-city-japan")],
    license: "CC0",
    shows: "An empty back street in Tokyo at night",
    blurb:
      "Black, white, cyan and magenta: the four colors many PC games had in the early eighties. They suit a street at night better than they suited most games.",
  },
  dunes: {
    by: MADE_HERE,
    sources: [model("Quiver Tree 02", "quiver_tree_02")],
    license: "CC0",
    shows: "Two quiver trees in the desert, with the sun low between them",
    blurb:
      "Six colors chosen for one sunset, matched by color, at 320 × 180. The sky is four of them and a Bayer matrix.",
  },
  whiskers: {
    by: "Photograph by Caleb Woods",
    sources: [commons("Wide-eyed_tiger_cat_(Unsplash).jpg")],
    license: "CC0",
    shows: "The face of a cat with wide eyes, up close",
    blurb:
      "The editor’s Game Boy look with more Contrast and Brightness: four greens and 160 × 144 pixels, the size of the console’s screen. From this close, two eyes and some whiskers are enough.",
  },
  galleon: {
    by: MADE_HERE,
    sources: [model("Dutch Ship Large 01", "dutch_ship_large_01")],
    license: "CC0",
    shows: "A sailing ship crossing in front of the setting sun",
    blurb:
      "The Commodore 64 palette is full of browns, grays and dull greens, and this is the picture for them. 320 × 240, close to its real screen.",
  },
  meow: {
    by: MADE_HERE,
    sources: [model("Concrete Cat Statue", "concrete_cat_statue")],
    license: "CC0",
    shows: "A cat statue drawn with the words meow and purr",
    blurb:
      "Your text runs across the picture and gets bolder where there is more light. Here the text is what the cat would say.",
    focus: { x: 0.42, y: 0 },
  },
  "water-lily": {
    by: "Photograph by Ryan Baker",
    sources: [commons("Water_lily_on_black_(Unsplash).jpg")],
    license: "CC0",
    shows: "A pink water lily with a yellow heart, drawn with characters",
    blurb:
      "ASCII works with a palette too. Each cell takes the character that matches its tone and the closest of the palette’s colors, so the petals come out pink and the heart yellow.",
  },
  carousel: {
    by: MADE_HERE,
    sources: [model("Horse Statue 01", "horse_statue_01")],
    license: "CC0",
    shows: "A horse statue turning, drawn with characters",
    blurb:
      "Edge ASCII follows the outline with slashes and bars and shades the rest by tone. Every frame is dithered with the same settings and saved as one GIF.",
  },
  lion: {
    by: MADE_HERE,
    sources: [model("Lion Head", "lion_head")],
    license: "CC0",
    shows: "A stone lion’s head",
    blurb:
      "Straight lines, pushed up where the stone catches light. Displacement does the carving: at 0 this would be a plain line screen.",
    focus: { y: 0.2 },
  },
  marble: {
    by: MADE_HERE,
    sources: [model("Marble Bust 01", "marble_bust_01")],
    license: "CC0",
    shows: "A marble bust, turned three quarters, half in shadow",
    blurb:
      "Banknote green, with the shading a banknote uses: Cross-Hatch lays one set of lines, then crosses it with a second where the shade gets deep.",
  },
  antinoos: {
    by: "Roman marble, ca. 130–138",
    fullTitle: "Marble portrait head of Antinoos",
    sources: [met(256530)],
    license: "CC0",
    shows: "The marble head of a young man, close up",
    blurb:
      "Line Screen draws the face with lines alone, lifted half a line where the marble takes the light. Pink on black, cropped to the head.",
  },
  seashell: {
    by: MADE_HERE,
    sources: [model("Lambis Shell", "lambis_shell")],
    license: "CC0",
    shows: "A spider conch shell and its shadow",
    blurb:
      "Navy ink on warm paper at 30°, like a plate in an old natural history book. White point clears the paper so the shell sits on nothing.",
  },
  "cafe-racer": {
    by: "Photograph from the rawpixel collection",
    sources: [rawpixel("3296226/free-photo-image-motorcycle-rider-apparel")],
    license: "CC0",
    shows: "A vintage motorcycle parked by a wall",
    blurb:
      "A plain line screen, 5 px at 30°, in one green. The lines get thick enough to close in the shade, and spokes and tank still read.",
  },
  "open-late": {
    by: "Photograph from the rawpixel collection",
    sources: [rawpixel("5939817/restaurant-night-tokyo-japan")],
    license: "CC0",
    shows: "Two people outside a small restaurant in Tokyo at night",
    blurb:
      "Line Screen in RGB: red, green and blue lines at three angles, added up on black. It looks like a photo of a television, taken too close.",
  },
  mercury: {
    by: MADE_HERE,
    sources: [],
    shows: "A ring of liquid metal, melting and closing again",
    blurb:
      "Forty-eight frames in black, two blues and white. Bayer keeps its pattern in the same place from frame to frame, so the metal moves and the texture doesn’t.",
  },
  turntable: {
    by: MADE_HERE,
    sources: [model("Marble Bust 01", "marble_bust_01")],
    license: "CC0",
    shows: "A marble bust turning around, drawn with lines",
    blurb:
      "Lines 4 px apart, bent by the light on a turning bust. The screen stays where it is and the face goes past under it.",
  },
  "horse-in-motion": {
    by: "Eadweard Muybridge, 1887",
    fullTitle: "Animal Locomotion, plate 626: the mare Annie G. galloping",
    sources: [commons("Muybridge_race_horse_animated.gif")],
    license: "Public domain",
    shows: "A horse and rider galloping",
    blurb:
      "Fifteen of Muybridge’s photographs in a loop, in the Game Boy’s four greens. Ordered dither keeps its pattern still from frame to frame, so only the horse moves.",
  },
};

/** The copy of a work's page; every work has one (checked by a unit test). */
export function getWorkGuide(slug: string, locale: Locale): WorkGuide {
  const guide = WORK_GUIDES[slug];
  return locale === "en" ? guide : { ...guide, ...WORDS_PT_BR[slug] };
}

export const workTitle = ({ slug, title }: Work, locale: Locale) =>
  locale === "en" ? title : TITLES_PT_BR[slug];

/** What a work's picture shows, in the page's language. */
export const workShows = (slug: string, locale: Locale) =>
  getWorkGuide(slug, locale).shows;

/** The part of a work a tight crop keeps. */
export const workFocus = (slug: string) => WORK_GUIDES[slug].focus;

/** The recipe of a work in one phrase, for captions. */
export const workCaption = (work: Work, locale: Locale) =>
  recipeCaption(workSettings(work), locale);

/** What a work's picture shows and how it is drawn, for its image. */
export function workAlt(work: Work, locale: Locale) {
  return `${workShows(work.slug, locale)}. ${workCaption(work, locale)}`;
}

/** Whether the scene was built for this site, and not photographed or painted. */
export const isMadeHere = (work: Work) =>
  WORK_GUIDES[work.slug].by === MADE_HERE;
