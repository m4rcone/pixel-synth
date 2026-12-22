"use client";

import { CircleHelp } from "lucide-react";
import { useEditorState } from "@/contexts/editor-context";
import { MAX_SAVED_PRESETS } from "@/lib/editor/presets";
import { useCommandKey } from "@/hooks/use-command-key";
import { bugReportUrl, FEATURE_IDEA_URL } from "@/lib/feedback";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { iconButton } from "./history-buttons";

/** What the controls don't say themselves, or through their info buttons. */
const TOPICS = [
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
];

/** A shortcut: what it does, its keys, and their names read aloud. */
type Shortcut = { does: string; keys: string; read?: string; wide?: boolean };

/** The shortcuts, by where they work, with this device's command key. */
function shortcuts(command: string): { where: string; keys: Shortcut[] }[] {
  const apple = command === "⌘";
  const key = apple ? "Command" : "Control";
  const press = (keys: string) => ({
    keys: `${command}${keys}`,
    read: `${key} ${keys === "\\" ? "backslash" : keys}`,
  });
  return [
    {
      where: "Shortcuts",
      keys: [
        { does: "Undo", ...press("Z") },
        {
          does: "Redo",
          ...(apple ? { keys: "⇧⌘Z", read: "Shift Command Z" } : press("Y")),
        },
        { does: "Export", ...press("S") },
        { does: "Open an image", ...press("O") },
        // Below lg the panel is always there.
        { does: "Show or hide the panel", ...press("\\"), wide: true },
        { does: "See the original", keys: "Hold Space" },
      ],
    },
    {
      where: "On a slider",
      keys: [
        { does: "Type a value", keys: "Enter, or a digit" },
        { does: "Back to its default", keys: "Double-click" },
      ],
    },
    {
      where: "On the image",
      keys: [
        { does: "Move it", keys: "Drag, or arrows" },
        {
          does: "Zoom",
          keys: "Scroll, + or −",
          read: "Scroll, plus or minus",
        },
        { does: "Fit it in the view", keys: "0" },
        { does: "1:1, 2×, 4×, 8×", keys: "1, 2, 4, 8" },
        {
          does: "Move the split",
          keys: "[ or ]",
          read: "Left or right square bracket",
        },
        { does: "Step a frame", keys: ", or .", read: "Comma or period" },
        { does: "Play or pause", keys: "K" },
      ],
    },
  ];
}

const linkClass =
  "text-fg hover:text-fg-strong hover:decoration-fg-strong focus-visible:ring-focus decoration-line-strong  font-medium underline underline-offset-4 transition-colors focus-visible:ring-2 focus-visible:outline-none";

export function HelpPopover() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Editor help"
          title="Help"
          className={iconButton}
        >
          <CircleHelp className="size-4.5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Editor help"
        className="max-h-(--radix-popover-content-available-height) w-80 overflow-y-auto text-sm"
      >
        <Shortcuts />
        <dl className="flex flex-col gap-3">
          {TOPICS.map((topic) => (
            <div key={topic.title}>
              <dt className="font-medium">{topic.title}</dt>
              <dd className="text-fg-muted mt-0.5 leading-relaxed">
                {topic.body}
              </dd>
            </div>
          ))}
        </dl>
        <FeedbackLinks />
      </PopoverContent>
    </Popover>
  );
}

/** The keys, first: what a visitor comes back for. Phones have none. */
function Shortcuts() {
  const command = useCommandKey();
  if (!command) return null;
  return (
    <div className="border-line mb-4 flex flex-col gap-3 border-b pb-4 max-md:hidden">
      {shortcuts(command).map(({ where, keys }) => (
        <section key={where}>
          <h2 className="mb-1 font-medium">{where}</h2>
          <dl>
            {keys.map(({ does, keys, read, wide }) => (
              <div
                key={does}
                className={cn(
                  "flex items-baseline justify-between gap-4 py-0.5",
                  wide && "max-lg:hidden",
                )}
              >
                <dt className="text-fg-muted">{does}</dt>
                <dd>
                  <kbd className="text-readout">
                    <span aria-hidden={read ? true : undefined}>{keys}</span>
                    {read && <span className="sr-only">{read}</span>}
                  </kbd>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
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
