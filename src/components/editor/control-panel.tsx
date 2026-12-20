"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ColorControls } from "./color-controls";
import { DitherControls } from "./dither-controls";
import { FilterControls } from "./filter-controls";
import { OutputControls } from "./output-controls";
import { LooksStrip, PresetsMenu } from "./presets-menu";
import { ResetButton } from "./reset-button";

type StatusProps = {
  /** Announces what a control did (a look, an undo) through the page. */
  onStatusChange?: (message: string) => void;
};

const SECTIONS: {
  id: "looks" | "dither" | "color" | "output" | "adjust";
  title: string;
  /** The tab's name on phones, where room is short. */
  tab: string;
  Controls: (props: StatusProps) => ReactNode;
  /** Beside the section's title. */
  Aside?: (props: StatusProps) => ReactNode;
}[] = [
  {
    id: "looks",
    title: "Looks",
    tab: "Looks",
    Controls: LooksStrip,
    Aside: PresetsMenu,
  },
  { id: "dither", title: "Dither", tab: "Dither", Controls: DitherControls },
  // Color shapes the look most, so it comes before size and the filters.
  { id: "color", title: "Color", tab: "Color", Controls: ColorControls },
  {
    id: "output",
    title: "Resolution",
    tab: "Size",
    Controls: OutputControls,
  },
  {
    id: "adjust",
    title: "Adjust",
    tab: "Adjust",
    Controls: FilterControls,
    Aside: ResetButton,
  },
];

type SectionId = (typeof SECTIONS)[number]["id"];

/**
 * The editor's inspector, rendered once and laid out by CSS: a column beside
 * the image from lg, every section in a list that scrolls; below lg, under
 * the image, one section at a time behind tabs, so the image stays in view.
 */
/** The control panel, which the bar's toggle hides from lg. */
export const CONTROL_PANEL_ID = "control-panel";

export function ControlPanel({
  className,
  onStatusChange,
}: StatusProps & { className?: string }) {
  const [shown, setShown] = useState<SectionId>("dither");

  return (
    <section
      id={CONTROL_PANEL_ID}
      aria-labelledby="control-panel-heading"
      className={cn("bg-surface flex flex-col lg:overflow-hidden", className)}
    >
      <h2 id="control-panel-heading" className="sr-only">
        Control panel
      </h2>

      <SectionTabs shown={shown} onShow={setShown} />

      {/* Scrollable on large screens; focusable so keyboard users can scroll it. */}
      <div
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="focus-visible:outline-focus relative flex flex-1 flex-col outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 lg:overflow-y-auto"
      >
        {SECTIONS.map(({ id, title, Controls, Aside }) => (
          <section
            key={id}
            id={`panel-${id}`}
            role="tabpanel"
            aria-labelledby={`panel-${id}-heading`}
            className={cn(
              "border-line flex flex-col gap-4 border-b px-4 py-5 last:border-b-0",
              shown !== id && "max-lg:hidden",
            )}
          >
            {/* Below lg the tab names the section: the title goes, its
                action stays. */}
            <div
              className={cn(
                "flex min-h-8 items-center justify-between gap-2",
                !Aside && "max-lg:hidden",
              )}
            >
              <h3
                id={`panel-${id}-heading`}
                className="text-section text-fg max-lg:sr-only"
              >
                {title}
              </h3>
              {Aside && (
                <div className="ml-auto">
                  <Aside onStatusChange={onStatusChange} />
                </div>
              )}
            </div>
            <Controls onStatusChange={onStatusChange} />
          </section>
        ))}
      </div>
    </section>
  );
}

/**
 * Below lg, picks the section the panel shows (arrow keys move between
 * them, as in any tab list). From lg every section shows and these hide.
 */
function SectionTabs({
  shown,
  onShow,
}: {
  shown: SectionId;
  onShow: (id: SectionId) => void;
}) {
  const tabs = useRef(new Map<SectionId, HTMLButtonElement>());

  function onKeyDown(event: KeyboardEvent, index: number) {
    const last = SECTIONS.length - 1;
    const next =
      event.key === "ArrowRight"
        ? index === last
          ? 0
          : index + 1
        : event.key === "ArrowLeft"
          ? index === 0
            ? last
            : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    const { id } = SECTIONS[next];
    onShow(id);
    tabs.current.get(id)?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label="Control panel sections"
      className="border-line grid grid-cols-5 border-b lg:hidden"
    >
      {SECTIONS.map(({ id, tab }, index) => {
        const selected = id === shown;
        return (
          <button
            key={id}
            ref={(element) => {
              if (element) tabs.current.set(id, element);
              else tabs.current.delete(id);
            }}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={selected}
            aria-controls={`panel-${id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onShow(id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "text-label focus-visible:outline-focus -mb-px h-12 border-b-2 transition-colors outline-none focus-visible:outline-2 focus-visible:-outline-offset-2",
              selected
                ? "border-fg text-fg"
                : "text-fg-muted hover:text-fg border-transparent",
            )}
          >
            {tab}
          </button>
        );
      })}
    </div>
  );
}
