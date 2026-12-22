"use client";

import { CircleHelp } from "lucide-react";
import { useEditorState } from "@/contexts/editor-context";
import { MAX_SAVED_PRESETS } from "@/lib/editor/presets";
import { bugReportUrl, FEATURE_IDEA_URL } from "@/lib/feedback";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { iconButton } from "./history-buttons";

const TIPS = [
  {
    title: "Looks",
    body: `A look applies a finished style in one step, starting from the defaults, at a resolution of its own. Pixel art and Game Boy shrink the image to about as many pixels as those screens had: export it at ×4 or ×8 to share. Save look keeps your own settings, up to ${MAX_SAVED_PRESETS} looks in this browser, to use on any image; the same menu deletes them.`,
  },
  {
    title: "Processing scale",
    body: "Dithers a smaller copy of the image; the canvas and the export enlarge it without smoothing, so every pixel stays a crisp block. Lower values give bigger, chunkier grain.",
  },
  {
    title: "Error diffusion",
    body: "For error diffusion algorithms: how much of each pixel’s rounding error spreads to its neighbors. Lower values give flatter, cleaner areas with fewer stray dots.",
  },
  {
    title: "Halftone screens",
    body: "Halftone, Line Screen and Cross-Hatch draw a grid of dots or lines that grow with the tone; Halftone’s dots take five shapes. Screen size is the distance between dots or lines, in processed pixels; angle turns the grid (45° is the classic for one ink). Big screens read best at full processing scale. On Line Screen, displacement lifts the lines where the image is bright (an oscilloscope or CRT look) and wave ripples them; both are measured in line spacings.",
  },
  {
    title: "ASCII",
    body: "ASCII and Edge ASCII draw the image with characters. Pick a character set, type your own, or repeat a text of yours across the image. Edge ASCII also traces the contours with lines. Export saves the characters as plain text too.",
  },
  {
    title: "Linear light",
    body: "Under Dither: dithers the light itself, so the midtones keep their brightness. Off is the classic look, with lighter midtones.",
  },
  {
    title: "Palette",
    body: "Dithers straight to a set of colors. “Match by color” suits many-hued palettes; “Match by brightness” suits single-hue ones like Game Boy or sepia.",
  },
  {
    title: "CMYK and RGB",
    body: "CMYK separates the image into cyan, magenta, yellow and black, dithers each ink on its own and overprints them on white paper, like a four-color press. With Halftone, the screens take the classic angles and form rosettes. Black ink sets how much of the shared gray prints in black instead of all three colors. RGB does the same with red, green and blue lights, added up on black like a screen’s.",
  },
  {
    title: "Knock out a color",
    body: "Under Color: leaves one color of the image transparent, to print on something of that color, such as a black shirt. Tolerance sets how close to it a color must be to go; Feather thins the edge of the cut out into dots.",
  },
  {
    title: "Seamless tile",
    body: "Under Resolution: makes the result repeat side by side without a seam, for fabric or a background. Repeat suits an image whose edges already meet; Mirror makes any image meet itself.",
  },
  {
    title: "Printing",
    body: "Print size, under Resolution, gives the image a width in millimeters, centimeters or inches: it shows the size of one pixel and a halftone’s ruling in LPI, and PNGs, plates and SVGs carry that size. Export also saves an SVG (a halftone’s dots as outlines, sharp at any size) and Plates: a ZIP with a file per ink, black for film and masters or each in its ink’s color. Misregistration, under Color, slips the inks apart like plates on a risograph; plates and SVGs stay in register.",
  },
  {
    title: "1-bit dot colors",
    body: "In 1-bit mode, each dot takes the color of its brightness band (highlights, midtones, shadows); neighboring bands blend where they meet, with no hard edge.",
  },
  {
    title: "Background",
    body: "The color behind the dots in 1-bit mode. Dots lighter than the background mark the light areas; darker dots mark the shadows, like ink on paper. Make it transparent to save a dither you can lay over other artwork; the canvas shows a checkerboard behind it.",
  },
  {
    title: "Levels",
    body: "Black point and white point pick the tones that become pure black and pure white; gamma lightens or darkens the midtones. Small changes here reshape a dither more than any other filter. Sharpen brings out fine edges before dithering.",
  },
  {
    title: "Invert and Edges",
    body: "Under Adjust: Invert dithers the negative of the image. Edges, in More filters, draws the image’s contours over it in black, so shapes hold where the dither alone would lose them.",
  },
  {
    title: "Animated GIF",
    body: "Plays in the canvas. Every frame shares one palette; save it as an animated GIF, or the shown frame as a PNG. Bayer and Blue Noise stay steady from frame to frame.",
  },
  {
    title: "Restore defaults",
    body: "Double-click a slider, or use the reset button next to its value. Reset returns every adjustment to its default; undo brings them back.",
  },
  {
    title: "Shortcuts",
    body: "⌘Z or Ctrl+Z undoes a change, ⇧⌘Z or Ctrl+Y redoes it. ⌘S or Ctrl+S saves, ⌘O or Ctrl+O opens an image. On a wide screen, ⌘\\ or Ctrl+\\ hides or shows the control panel. Hold Space to see the original.",
  },
  {
    title: "Replace the image",
    body: "Drop or paste another image over the canvas, or use Replace image in the image menu, at the top: the settings stay, so one look can go on many images.",
  },
  {
    title: "Canvas",
    body: "Drag to pan, scroll or pinch to zoom. 1:1 shows one processed pixel per screen pixel, the dither as it really is. With the canvas focused: arrow keys pan, + and − zoom, 0 fits the image, 1, 2, 4 and 8 pick a zoom. In split view, [ and ] move the divider. In an animation, comma and period step a frame, K plays or pauses.",
  },
];

const linkClass =
  "text-fg hover:text-fg-strong hover:decoration-fg-strong focus-visible:ring-focus decoration-line-strong  font-medium underline underline-offset-4 transition-colors focus-visible:ring-2 focus-visible:outline-none";

export function HelpPopover() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label="Editor help" className={iconButton}>
          <CircleHelp className="size-4.5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Editor help"
        className="max-h-(--radix-popover-content-available-height) w-80 overflow-y-auto text-sm"
      >
        <dl className="flex flex-col gap-3">
          {TIPS.map((tip) => (
            <div key={tip.title}>
              <dt className="font-medium">{tip.title}</dt>
              <dd className="text-fg-muted mt-0.5 leading-relaxed">
                {tip.body}
              </dd>
            </div>
          ))}
        </dl>
        <FeedbackLinks />
      </PopoverContent>
    </Popover>
  );
}

/** Rendered only while the popover is open, so the report reflects that moment. */
function FeedbackLinks() {
  const { settings, status, source, result } = useEditorState();
  const reportUrl = bugReportUrl({
    settings,
    status,
    source: source && {
      width: source.pixels.width,
      height: source.pixels.height,
    },
    result: result && { width: result.width, height: result.height },
    userAgent: typeof navigator === "undefined" ? "" : navigator.userAgent,
  });

  return (
    <div className="border-line mt-4 flex flex-col gap-2 border-t pt-3">
      <p className="text-fg-muted leading-relaxed">
        Found a bug or have an idea? Tell us on GitHub. Bug reports include your
        settings and browser, never your image.
      </p>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <a
          href={reportUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          Report a bug
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        <a
          href={FEATURE_IDEA_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          Suggest a feature
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </div>
  );
}
