/**
 * The editor's texts, besides the names its panel shares with the site's
 * pages (panel.ts): the bar and its menus, the start, the canvas, what the
 * controls explain, the windows, what a screen reader is told and what can
 * go wrong. Only the editor's page loads them.
 */

import { PANEL } from "@/i18n/en/panel";
import {
  MAX_SAVED_PRESETS,
  PANEL_PRESETS,
  type PanelPresetId,
} from "@/lib/editor/presets";
import type { PrintUnit } from "@/lib/editor/print";
import type {
  AsciiSet,
  ColorSettings,
  ScanOrder,
  TileMode,
  ToneSlot,
} from "@/lib/editor/settings";
import {
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  type PaletteMatch,
} from "@/lib/palettes";
import { STARTERS, type StarterSlug } from "@/lib/starters";
import { getWork, type Work } from "@/lib/works";

type ColorMode = ColorSettings["mode"];
type Size = { width: number; height: number };

/** What an export holds one of per plate, or per layer. */
export type ExportPart = "ink" | "light" | "color";

const count = (n: number) => n.toLocaleString("en-US");

export const EDITOR = {
  panel: PANEL,

  heading: "PixelSynth editor",
  workspace: "Image editor workspace",
  /** A gallery work's name. */
  workTitle: ({ title }: Pick<Work, "slug" | "title">): string => title,
  dropToReplace: "Drop to replace the image. The settings stay.",

  /** Said as it happens, for who can't see it. */
  says: {
    undone: "Undone.",
    redone: "Redone.",
    opening: "Opening image.",
    loaded: "Image loaded.",
    animationLoaded: (frames: number) =>
      `Animated GIF loaded: ${frames} frames.`,
    /** After a crop, or its undo. */
    resized: ({ width, height }: Size) =>
      `The image is now ${width} by ${height} pixels.`,
    nothingToSave: "Nothing to save until the image renders.",
    panelShown: "Control panel shown.",
    panelHidden: "Control panel hidden.",
  },
  /** A render's start and end. */
  renders: {
    image: "Rendering image.",
    animation: "Rendering animation.",
    imageReady: "Rendered image is ready.",
    animationReady: "Animation ready.",
  },
  /** Over the canvas while it works. */
  busy: {
    opening: "Opening",
    rendering: "Processing",
    animation: "Rendering animation",
    frame: (frame: number, of: number) => `Rendering frame ${frame} of ${of}`,
  },
  /** What a failed render offers. */
  retry: {
    smaller: ({ width, height }: Size) =>
      `Reduce size to ${width} × ${height} px`,
    again: "Try again",
  },

  bar: {
    undo: "Undo",
    redo: "Redo",
    reset: "Reset",
    resetAll: "Reset all adjustments",
    wasReset: "Adjustments reset.",
    share: "Share",
    help: "Help",
    helpName: "Editor help",
    export: "Export",
    panel: "Control panel",
  },

  menu: {
    name: "Image menu",
    site: "Site",
    open: "Open image…",
    replace: "Replace image…",
    crop: "Crop and rotate…",
    discard: "Discard image…",
    confirm: {
      title: "Discard image?",
      text: "The image, all adjustments and the processed result will be removed. This action cannot be undone.",
      cancel: "Cancel",
      discard: "Discard",
    },
  },

  /** The editor without an image. */
  start: {
    title: "Drop an image",
    text: "or paste one from the clipboard. It never leaves this browser.",
    choose: "Choose image",
    opening: "Opening image…",
    works: "No image handy? Start from a work",
    /** With settings of the visitor's own: "Bayer 4×4 · Game Boy". */
    worksWith: (look: string) => `No image handy? Try ${look} on a work`,
    noDither: "No dither",
    customPalette: "Custom palette",
    extracted: "Colors from the image",
    /** The recipe of each work to start from, in a few words. */
    starters: Object.fromEntries(
      STARTERS.map(({ slug }) => [slug, getWork(slug)!.short]),
    ) as Record<StarterSlug, string>,
    loading: "Loading…",
    gallery: (works: number) => `All ${works} works in the gallery`,
    /** The rest of that line, around its button. */
    sample: {
      before: "· or try the",
      name: "animated sample",
      loading: "loading…",
      after: "(GIF)",
    },
    limit: (pixels: number) => `Max ${pixels} px`,
    limitNote: ": larger images are scaled down",
    local: "Local",
    localNote: ": nothing is uploaded",
  },

  /** Why an image, or a link, doesn't open. */
  problems: {
    svg: (name: string) =>
      `SVG files aren’t supported. Export “${name}” as PNG and try again.`,
    /** `formats`: the names of those the editor opens. */
    notAnImage: (name: string, formats: readonly string[]) =>
      `“${name}” is not an image. Choose a ${formats.slice(0, -1).join(", ")} or ${formats.at(-1)} file.`,
    /** `side`: the longest one to try again with, in pixels. */
    tooLarge: (name: string, { width, height }: Size, side: number) =>
      `“${name}” is too large to open on this device (${count(width)} × ${count(height)} pixels). Reduce it to ${count(side)} pixels on its longest side and try again.`,
    unreadable: (name: string) =>
      `Your browser can’t read “${name}”. Convert it to PNG or JPEG and try again.`,
    unprepared: "Couldn’t prepare the image.",
    tooManyFrames: (name: string, most: number) =>
      `“${name}” has more than ${most} frames, the most an animation can have here. Trim the GIF and try again.`,
    frameTooLarge: (name: string, millions: number) =>
      `“${name}” is too large to animate here: ${millions} million pixels per frame at most. Reduce its size and try again.`,
    animationTooLarge: (name: string, millions: number) =>
      `“${name}” is too large to animate here: ${millions} million pixels across all frames at most. Trim frames or reduce its size and try again.`,
    pasted: "Couldn’t open the pasted image.",
    other: "Couldn’t open that image.",
    /** An image dragged out of a web page comes as a link, not a file. */
    fromPage:
      "Images dragged from a web page can’t be read here. Save the image to your device, then drop the file.",
    sample:
      "Couldn’t load the sample image. Check your connection and try again.",
    work: (title: string) =>
      `Couldn’t open ${title}. Check your connection and try again.`,
    noWork: "This work isn’t in the gallery. Check the link.",
    settingsLink:
      "This settings link can’t be read. Check that it was copied whole.",
  },

  compare: {
    label: "Compare",
    original: "Original",
    split: "Split",
    result: "Result",
    says: {
      original: "Showing original image.",
      split: "Split view on. Original on the left, result on the right.",
      result: "Showing processed image.",
    },
  },

  zoom: {
    label: "Zoom",
    fit: "Fit",
    in: "Zoom in",
    out: "Zoom out",
    fitted: (zoom: string) => `Zoom to fit, ${zoom}.`,
    at: (zoom: string) => `Zoom ${zoom}.`,
  },

  playback: {
    play: "Play animation",
    pause: "Pause animation",
    playing: "Animation playing.",
    paused: "Animation paused.",
    slider: "Frame",
    frame: (frame: number, of: number) => `Frame ${frame} of ${of}`,
  },

  canvas: {
    /** What it is, in place of "application". */
    role: "interactive image canvas",
    original: "Original image canvas",
    result: "Processed image canvas",
    tiled: "Processed image canvas, repeated as a tile",
    split: "Split comparison canvas, original on the left",
    keys: "Interactive image preview. Use arrow keys to pan, Shift plus arrow keys to pan farther, plus or equals to zoom in and minus to zoom out. 0 fits the image in the view; 1 shows it 1:1, one processed pixel per screen pixel, and 2, 4 and 8 enlarge it that many times. Hold Space to see the original. In split view, the left and right square brackets move the divider.",
    animationKeys:
      "In an animation, comma and period step one frame back or forward, and K plays or pauses.",
    panned: {
      up: "Canvas panned up.",
      right: "Canvas panned right.",
      down: "Canvas panned down.",
      left: "Canvas panned left.",
    },
    edge: "The image is at the edge of the view.",
    divider: (percent: number) => `Divider at ${percent}%.`,
  },

  /** The panel, and what its controls have in common. */
  controls: {
    title: "Control panel",
    tabs: "Control panel sections",
    about: (control: string) => `About ${control.toLowerCase()}`,
    reset: (control: string) => `Reset ${control.toLowerCase()} to default`,
    type: "Type a value",
    /** How many of the options folded away aren't at their default. */
    changed: (options: number) => `${options} changed`,
    moreOptions: "More options",
    seed: "Seed",
    reroll: "Reroll",
  },

  looks: {
    panel: Object.fromEntries(
      PANEL_PRESETS.map(({ id, name, description }) => [
        id,
        { name, description },
      ]),
    ) as Record<PanelPresetId, { name: string; description: string }>,
    applied: (look: string) => `${look} applied.`,
    unreadable: (look: string) => `${look} can’t be read any more.`,
    save: "Save look",
    name: "Look name",
    saveName: "Save",
    saved: (look: string) => `${look} saved.`,
    full: `You can keep ${MAX_SAVED_PRESETS} looks of your own. Delete one to save another.`,
    refused: "This browser won’t store looks right now.",
    /** One look, then the list of them. */
    here: "Saved in this browser",
    allHere: "Saved in this browser",
    of: (saved: number) => `${saved} of ${MAX_SAVED_PRESETS}`,
    none: "Looks you save join the others, ready for any image. They stay in this browser.",
    delete: (look: string) => `Delete ${look}`,
    deleted: (look: string) => `${look} deleted.`,
  },

  dither: {
    choose: "Select an algorithm",
    none: "No dithering",
    shimmers:
      "Error diffusion can shimmer between frames; Bayer or Blue Noise stay stable.",
    /** Of one that mixes palette colors, where there are none to mix. */
    unmixed: (algorithm: string, same: string, mode: ColorMode) =>
      `${algorithm} mixes palette colors: ${
        {
          mono: "in 1-bit it gives",
          cmyk: "CMYK dithers each ink alone, so it gives",
          palette: "matched by brightness, it gives",
          rgb: "RGB dithers each light alone, so it gives",
        }[mode]
      } the same result as ${same}.`,
    matchByColor: "Match by color",
    use: (palette: string) => `Use ${palette}`,
    keepsTone:
      "Error diffusion keeps the tone: the threshold changes the texture.",
    /** A screen's ruling in print: "65.2 LPI at 200 mm wide". */
    lpi: (lpi: string, width: string) => `${lpi} LPI at ${width} wide`,
    displacementInfo:
      "Lifts the lines where the image is bright, like an oscilloscope or an old TV. Measured in line spacings.",
    /** What the options folded away are for, after "More options". */
    more: "for the dither",
    scanOrder: "Scan order",
    scans: {
      serpentine: "Serpentine",
      raster: "Raster",
    } as Record<Exclude<ScanOrder, "auto">, string>,
    linearInfo:
      "Dithers the light itself, so midtones keep their brightness. Off, the classic look: midtones come out lighter.",
  },

  ascii: {
    /** A taste of each set, beside its name. */
    tastes: {
      standard: ".-:+=*%@#",
      detailed: "95 characters",
      blocks: "░▒▓█",
      digits: "0–9",
      custom: "yours",
      text: "in order",
    } as Record<AsciiSet, string>,
    customHint: "Sorted from lightest to heaviest.",
    customEdgesHint:
      "Sorted from lightest to heaviest. Leave it empty for the edges alone.",
    textHint: "Repeats across the image, bolder where the tone is fuller.",
    grid: (columns: number, rows: number) => `${columns} × ${rows} characters`,
    edgesInfo:
      "How faint an edge can be and still get a line character. Low traces only the hardest contours.",
    /** In a palette: which way the characters stand out. */
    tones: "Characters",
    light: "Light on dark",
    dark: "Dark on light",
  },

  adjust: {
    more: "More filters",
    invertInfo:
      "The negative of the image, taken after the filters: the dither sees its lights and darks, and its hues, swapped.",
    edgesInfo:
      "Draws the image’s contours over it in black, so shapes hold where the dither alone would lose them. Higher draws fainter ones too. They are the contours of the image as it came: wash it out with Brightness and the lines stay.",
  },

  color: {
    dotColorsInfo: [
      "Dots lighter than the background mark the light areas; darker ones mark the shadows, like ink on paper.",
      "With two or three colors, each dot takes the color of its brightness band, and neighboring bands blend where they meet.",
    ],
    /** After a number of dot colors, for screen readers. */
    count: (colors: number): string => (colors === 1 ? " color" : " colors"),
    bands: {
      highlights: "Highlights",
      midtones: "Midtones",
      shadows: "Shadows",
    } as Record<ToneSlot, string>,
    /** After a band's name, on its color, for screen readers. */
    ofBand: " color",
    darkDots: "Dots darker than the background mark the shadows, like ink.",
    lightDots: "Dots lighter than the background mark the light areas.",

    inks: "Inks",
    lights: "Lights",
    /** Before an ink's screen angle, for screen readers. */
    screenAt: "screen at ",
    inksInfo:
      "Each ink is dithered on its own, then overprinted on white paper.",
    inksAngles:
      "The screen angle sets black; the other inks keep the classic 30° and 45° offsets, so the screens form rosettes instead of moiré.",
    blackInfo:
      "How much of the gray that cyan, magenta and yellow share prints in black instead. 0% prints no black.",
    lightsInfo:
      "Red, green and blue are dithered each on its own, then added up on black, the way a screen makes its colors: eight in all.",
    lightsAngles:
      "The screen angle sets green; red and blue sit 30° to either side, so the screens form rosettes instead of moiré.",
    misregistrationInfo:
      "Prints each ink this far off its place, each in a direction of its own, the way plates land on a risograph or a screen press. Plates and SVG exports stay in register.",
    /** What the options folded away are for, after "More options". */
    more: "for color",
  },

  /** The inks the editor names, by id; a palette's go by their color. */
  inks: {
    cyan: "Cyan",
    magenta: "Magenta",
    yellow: "Yellow",
    black: "Black",
    red: "Red",
    green: "Green",
    blue: "Blue",
    ink: "Ink",
    highlights: "Highlights",
    midtones: "Midtones",
    shadows: "Shadows",
  } as Partial<Record<string, string>>,

  palette: {
    choose: "Choose a palette",
    count: (colors: number) => `${colors} ${colors === 1 ? "color" : "colors"}`,
    later: "Colors appear after the next render.",
    /** How many to take from the image. */
    extractCount: "Colors",
    matchInfo: {
      color: "Each pixel takes the closest palette color. Best for many hues.",
      brightness:
        "Image brightness runs through the palette from darkest to lightest. Best for single-hue palettes.",
    } as Record<PaletteMatch, string>,
    extract: "Extract from image",
    edit: "Edit colors",
    custom: "Custom colors",
    colorNumber: (n: number) => `Color ${n}`,
    removeColor: (n: number) => `Remove color ${n}`,
    addColor: "Add color",
    kept: `Saved in this browser. ${MIN_PALETTE_COLORS}–${MAX_PALETTE_COLORS} colors.`,
  },

  paletteImport: {
    open: "Import",
    title: "Import a palette",
    text: "Paste hex codes, or open a palette file. Lospec’s HEX, GPL, PAL and Paint.NET TXT downloads all work. The colors replace your custom palette.",
    field: "Colors",
    file: "Open file",
    submit: "Import colors",
    /** `found`: how many the file has, of which `colors` were kept. */
    done: (colors: number, name: string | null, found: number) =>
      `Imported ${colors} colors${name ? ` from ${name}` : ""}.${
        found > colors ? ` Kept the first ${colors} of ${found}.` : ""
      }`,
    noColors:
      "No colors found. Paste hex codes, or open a HEX, GPL, PAL or Paint.NET TXT palette file.",
    oneColor: `Only 1 color found. A palette needs at least ${MIN_PALETTE_COLORS}.`,
    tooLarge: "That file is too large to be a palette.",
    unreadable: "Couldn’t read that file.",
  },

  knockout: {
    label: "Knock out a color",
    info: "Leaves out what would print in one color, for a print on something of that color: a black shirt needs no black. Where the color fades into the others, the cut thins out into dots, as film for DTF needs.",
    color: "Color to knock out",
    tolerance: "Tolerance",
    toleranceInfo:
      "How close to the color a pixel has to be to go altogether. 0% takes only the color itself.",
    feather: "Feather",
    featherInfo:
      "How much further the cut fades out. Pixels there thin out into dots, brighter the fewer they are, so over the color they still add up to the image. 0% cuts a hard edge.",
  },

  size: {
    /** The slider, beside a field for the width. */
    scale: "Scale",
    more: "Tile and print size",
    tile: "Seamless tile",
    tiles: { off: "Off", repeat: "Repeat", mirror: "Mirror" } as Record<
      TileMode,
      string
    >,
    tileInfo:
      "Makes the result a tile that repeats side by side without a seam, for fabric, wrapping paper or a background. Repeat is for an image whose edges already meet; Mirror lays out four mirrored copies, so any image does. Patterns close on the tile, screens turn a little to fit, and the canvas shows it repeated.",
    /** A tile's size moved to hold whole patterns (null: characters). */
    fitted: ({ width, height }: Size, pattern: Size | null) =>
      `${width} × ${height} px: whole ${
        pattern
          ? `${pattern.width} × ${pattern.height} px patterns`
          : "characters"
      }, so they meet at the edges.`,
    print: "Print size",
    printInfo:
      "The width the image prints at. PNG, plates and SVG exports carry it, so layout, RIP and laser software open them at that size. The pixels stay the same: a larger print makes each one larger.",
    width: "Width",
    unit: "Unit",
    units: { mm: "mm", cm: "cm", in: "in" } as Record<PrintUnit, string>,
    onePixel: (size: string) => `one pixel is ${size}`,
    tooFine: (least: string) =>
      `Fine on paper. On film, mesh or a transfer, marks under ${least} may not hold: lower the output size or print larger.`,
  },

  crop: {
    title: "Crop and rotate",
    keys: "Drag the frame, its sides or its corners. With the keyboard, the arrow keys move the frame, Shift and the arrow keys resize it, and Enter applies the crop.",
    /** The same, for who sees the keyboard's focus on the frame. */
    keysShort: "Arrow keys move the frame, with Shift they resize it",
    reset: "Reset",
    cancel: "Cancel",
    apply: "Apply",
    /** What the frame is, in place of "application". */
    role: "crop frame",
    frame: ({ width, height }: Size) => `Frame, ${width} by ${height}`,
    place: ({ width, height, x, y }: Size & { x: number; y: number }) =>
      `${width} by ${height} pixels, ${x} from the left and ${y} from the top`,
    rotateLeft: "Rotate left",
    rotateRight: "Rotate right",
    flipHorizontal: "Flip horizontal",
    flipVertical: "Flip vertical",
    proportions: "Proportions",
    free: "Free",
    original: "Original",
  },

  share: {
    name: "Share settings",
    title: "Share these settings",
    text: "The link reopens the editor with the same look for any image. It never includes your image.",
    link: "Settings link",
    copy: "Copy link",
    copied: "Link copied",
    done: "Link copied to the clipboard.",
    failed:
      "Couldn’t copy automatically. The link is selected: copy it with your keyboard.",
  },

  export: {
    title: "Export",
    format: "Format",
    /** The formats of an animation, for screen readers. */
    animatedGif: "Animated GIF",
    thisFrame: (format: string) => `${format} (this frame)`,
    plates: "Plates",
    text: "Text",
    framesFailed:
      "Some frames failed to render. Change a setting to try again.",
    framesPending: "Wait for every frame to render to save a GIF.",
    frameShown: "Saves the frame shown.",

    moreInks: (inks: number) => `+${inks} more`,
    platesIn: "Plates in",
    inBlack: "Black",
    inInk: "Ink",
    files: "Files",
    paperPlate: (color: string) =>
      `A plate for the lightest color too (${color})`,

    size: "Size",
    sizeName: (
      factor: number,
      { width, height }: Size,
      dpi: number | null,
      suggested: boolean,
    ) =>
      `${factor}x, ${width} by ${height} pixels${dpi === null ? "" : `, ${dpi} dots per inch`}${suggested ? ", suggested" : ""}`,
    suggested: "Suggested",

    fileName: "File name",
    /** After it, for screen readers. */
    savedAs: (extension: string) => `, saved as .${extension}`,

    /** What the file will be, a sentence at a time. */
    about: {
      gif: (frames: number, size: string) => `${frames} frames at ${size} px.`,
      plates: (files: "png" | "svg", part: ExportPart, black: boolean) =>
        `A ZIP with ${files === "svg" ? "an SVG" : "a PNG"} per ${part}${black ? ", black where it prints," : ""} and the image they ${part === "light" ? "make" : "print"}, all in register.`,
      svg: (part: ExportPart) => `A vector file with a layer per ${part}.`,
      png: "Lossless PNG.",
      text: (columns: number, rows: number) =>
        `The characters as plain text, ${columns} to a line and ${rows} lines, for a monospaced font.`,
      /**
       * What a text can't carry, by color mode: it has one character per
       * cell and no colors, so it follows the image's brightness.
       */
      textLeaves: {
        mono: "",
        palette:
          "The colors stay behind: each character is picked by brightness alone.",
        cmyk: "The four inks’ characters share no grid: the text has one, picked by brightness.",
        rgb: "The three lights’ characters share no grid: the text has one, picked by brightness.",
      } as Record<ColorMode, string>,
      outlines:
        "The screen’s dots are drawn as smooth outlines, sharp at any size.",
      squares: "Every pixel is drawn as a square, sharp at any size.",
      heavy:
        "An image this large makes a heavy file: a lower resolution keeps it light.",
      crisp: "Enlarged without smoothing, so every pixel stays a crisp block.",
      platesInRegister:
        "The misregistration is left out: the press adds its own.",
      layersInRegister: (part: ExportPart) =>
        `The ${part}s are in register: the misregistration is left out.`,
      tooLarge: (factors: readonly number[], gif: boolean) =>
        `×${factors.join(", ×")} ${factors.length > 1 ? "are" : "is"} too large ${gif ? "for a GIF this long" : "for browsers to draw"}.`,
      opensAt: (size: string) => `Opens at ${size}.`,
      lowDpi: (least: number) =>
        `Under ${least} DPI, a printer may soften the pixels’ edges.`,
    },

    copy: "Copy",
    copied: "Image copied. Paste it anywhere.",
    textCopied: "Text copied. Paste it where the font is monospaced.",
    save: {
      gif: "Save GIF",
      png: "Save PNG",
      svg: "Save SVG",
      plates: "Save plates",
      txt: "Save text",
    },
    /** After it, for screen readers. */
    saveSize: ({ width, height }: Size) => `, ${width} by ${height} pixels`,
    saving: "Saving…",
    renderFailed: "Render failed",
    rendering: "Rendering…",

    failed: {
      file: "Your browser couldn’t write this file. Lower the resolution and try again.",
      image: ({ width, height }: Size) =>
        `Your browser couldn’t create a ${width} × ${height} image. Choose a smaller size.`,
      colors: "These frames use more than 256 colors, the most a GIF holds.",
      unsupported:
        "This browser can’t write these files. Save a PNG instead, or try a current browser.",
      copy: "Your browser couldn’t copy the image. Save it instead, or choose a smaller size.",
      copyText: "Your browser couldn’t copy the text. Save it instead.",
    },
  },

  help: {
    /** What the controls don't say themselves, or in their info buttons. */
    topics: [
      {
        title: "Output size",
        body: "The image is dithered at this size, one dot per pixel. A smaller size gives bigger, blockier dots. Export enlarges the result without blurring it.",
      },
      {
        title: "Looks",
        body: `One click sets a finished style, at a size of its own. Save look keeps your settings in this browser, up to ${MAX_SAVED_PRESETS} looks. Open, drop or paste another image and the settings stay.`,
      },
      {
        title: "Error diffusion",
        body: "How much of each pixel’s rounding error goes to its neighbors. Lower values give flatter areas with fewer stray dots.",
      },
      {
        title: "Contrast and levels",
        body: "Small changes here reshape a dither the most. Gamma lightens or darkens the midtones. In More filters, Black point and White point pick the tones that turn pure black and pure white.",
      },
      {
        title: "Printing",
        body: "Print size, under Size, gives the image a width on paper, and the files carry it. An SVG keeps a halftone’s dots sharp at any size. Plates saves a file per ink, black for film or each in its color.",
      },
      {
        title: "Animated GIFs",
        body: "Bayer and Blue Noise hold still from frame to frame, while error diffusion shimmers. Export saves the animation, or the frame on screen as a PNG.",
      },
    ],

    /** The shortcuts, by where they work. */
    everywhere: "Shortcuts",
    onSlider: "On a slider",
    onImage: "On the image",
    does: {
      undo: "Undo",
      redo: "Redo",
      export: "Export",
      open: "Open an image",
      panel: "Show or hide the panel",
      original: "See the original",
      type: "Type a value",
      reset: "Back to its default",
      move: "Move it",
      zoom: "Zoom",
      fit: "Fit it in the view",
      zooms: "1:1, 2×, 4×, 8×",
      split: "Move the split",
      step: "Step a frame",
      play: "Play or pause",
    },
    /** What to press or do, where it isn't a key's own name. */
    keys: {
      original: "Hold Space",
      type: "Enter, or a digit",
      reset: "Double-click",
      move: "Drag, or arrows",
      zoom: "Scroll, + or −",
      split: "[ or ]",
      step: ", or .",
    },
    /** The keys that are signs, as they are read aloud. */
    read: {
      command: "Command",
      control: "Control",
      shift: "Shift",
      backslash: "backslash",
      zoom: "Scroll, plus or minus",
      split: "Left or right square bracket",
      step: "Comma or period",
    },

    feedback:
      "Found a bug or have an idea? Tell us on GitHub. Bug reports include your settings and browser, never your image.",
    bug: "Report a bug",
    idea: "Suggest a feature",
    newTab: "(opens in a new tab)",
  },
};

export type EditorTexts = typeof EDITOR;
