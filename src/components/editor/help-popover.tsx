"use client";

import { CircleHelp } from "lucide-react";
import { useEditorState } from "@/contexts/editor-context";
import { useCommandKey } from "@/hooks/use-command-key";
import type { EditorTexts } from "@/i18n/en/editor";
import { useEditorTexts, useLocale } from "@/i18n/texts";
import { bugReportUrl, FEATURE_IDEA_URL } from "@/lib/feedback";
import { BAR_ROOM } from "@/lib/nav";
import { LanguageLink } from "@/components/language-link";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { iconButton } from "./history-buttons";

/** A shortcut: what it does, its keys, and their names read aloud. */
type Shortcut = { does: string; keys: string; read?: string; wide?: boolean };

/** The shortcuts, by where they work, with this device's command key. */
function shortcuts(
  command: string,
  { everywhere, onSlider, onImage, does, keys, read }: EditorTexts["help"],
): { where: string; keys: Shortcut[] }[] {
  const apple = command === "⌘";
  const key = apple ? read.command : read.control;
  const press = (keys: string) => ({
    keys: `${command}${keys}`,
    read: `${key} ${keys === "\\" ? read.backslash : keys}`,
  });
  return [
    {
      where: everywhere,
      keys: [
        { does: does.undo, ...press("Z") },
        {
          does: does.redo,
          ...(apple
            ? { keys: "⇧⌘Z", read: `${read.shift} ${read.command} Z` }
            : press("Y")),
        },
        { does: does.export, ...press("S") },
        { does: does.open, ...press("O") },
        // Below lg the panel is always there.
        { does: does.panel, ...press("\\"), wide: true },
        { does: does.original, keys: keys.original },
      ],
    },
    {
      where: onSlider,
      keys: [
        { does: does.type, keys: keys.type },
        { does: does.reset, keys: keys.reset },
      ],
    },
    {
      where: onImage,
      keys: [
        { does: does.move, keys: keys.move },
        { does: does.zoom, keys: keys.zoom, read: read.zoom },
        { does: does.fit, keys: "0" },
        { does: does.zooms, keys: "1, 2, 4, 8" },
        { does: does.split, keys: keys.split, read: read.split },
        { does: does.step, keys: keys.step, read: read.step },
        { does: does.play, keys: "K" },
      ],
    },
  ];
}

const linkClass =
  "text-fg hover:text-fg-strong hover:decoration-fg-strong focus-visible:ring-focus decoration-line-strong  font-medium underline underline-offset-4 transition-colors focus-visible:ring-2 focus-visible:outline-none";

export function HelpPopover() {
  const locale = useLocale();
  const { bar, help } = useEditorTexts();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={bar.helpName}
          title={bar.help}
          className={iconButton}
        >
          <CircleHelp className="size-4.5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label={bar.helpName}
        className="max-h-(--radix-popover-content-available-height) w-80 overflow-y-auto text-sm"
      >
        <Shortcuts />
        <dl className="flex flex-col gap-3">
          {help.topics.map((topic) => (
            <div key={topic.title}>
              <dt className="font-medium">{topic.title}</dt>
              <dd className="text-fg-muted mt-0.5 leading-relaxed">
                {topic.body}
              </dd>
            </div>
          ))}
        </dl>
        <FeedbackLinks />
        {/* In a narrower bar the image's menu has it, with the places. */}
        <div
          className={cn(
            "border-line mt-4 border-t pt-3",
            BAR_ROOM[locale].places,
          )}
        >
          <LanguageLink locale={locale} className={linkClass} />
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** The keys, first: what a visitor comes back for. Phones have none. */
function Shortcuts() {
  const command = useCommandKey();
  const { help } = useEditorTexts();
  if (!command) return null;
  return (
    <div className="border-line mb-4 flex flex-col gap-3 border-b pb-4 max-md:hidden">
      {shortcuts(command, help).map(({ where, keys }) => (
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
  const { help } = useEditorTexts();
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
      <p className="text-fg-muted leading-relaxed">{help.feedback}</p>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <a
          href={reportUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          {help.bug}
          <span className="sr-only"> {help.newTab}</span>
        </a>
        <a
          href={FEATURE_IDEA_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          {help.idea}
          <span className="sr-only"> {help.newTab}</span>
        </a>
      </div>
    </div>
  );
}
