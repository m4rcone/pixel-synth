"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { ColorControls } from "./color-controls";
import { DitherControls } from "./dither-controls";
import { FilterControls } from "./filter-controls";
import { OutputControls } from "./output-controls";
import { PresetsMenu } from "./presets-menu";
import { ResetButton } from "./reset-button";

const SECTIONS = [
  { id: "output", title: "Output", Controls: OutputControls },
  { id: "dither", title: "Dither", Controls: DitherControls },
  // Color shapes the look most, so it comes before the fine-tuning filters.
  { id: "color", title: "Color", Controls: ColorControls },
  { id: "adjust", title: "Adjust", Controls: FilterControls },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

/**
 * The editor's inspector, rendered once and laid out by CSS: a sheet beside
 * the image from lg, every section in a column that scrolls; below lg, under
 * the image, one section at a time behind tabs, so the image stays in view.
 */
export function ControlPanel({
  className,
  onStatusChange,
}: {
  className?: string;
  /** Announces what a control did (a preset, an undo) through the page. */
  onStatusChange?: (message: string) => void;
}) {
  const [shown, setShown] = useState<SectionId>("dither");

  return (
    <section
      aria-labelledby="control-panel-heading"
      className={cn(
        "sheet shadow-panel flex flex-col rounded-xl lg:overflow-hidden",
        className,
      )}
    >
      <h2 id="control-panel-heading" className="sr-only">
        Control panel
      </h2>
      <div className="border-line flex items-center gap-2 border-b p-3">
        <PresetsMenu onStatusChange={onStatusChange} />
        <ResetButton onStatusChange={onStatusChange} />
      </div>

      <SectionTabs shown={shown} onShow={setShown} />

      {/* Scrollable on large screens; focusable so keyboard users can scroll it. */}
      <div
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="focus-visible:outline-focus relative flex flex-1 flex-col rounded-b-xl outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 lg:overflow-y-auto"
      >
        {SECTIONS.map(({ id, title, Controls }) => (
          <section
            key={id}
            id={`panel-${id}`}
            role="tabpanel"
            aria-labelledby={`panel-${id}-heading`}
            className={cn(
              "border-line flex flex-col gap-4 border-b px-4 py-4 last:border-b-0",
              shown !== id && "max-lg:hidden",
            )}
          >
            <h3
              id={`panel-${id}-heading`}
              className="text-section text-fg max-lg:sr-only"
            >
              {title}
            </h3>
            <Controls />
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
      className="bg-sunken mx-3 mt-3 grid grid-cols-4 gap-0.5 rounded-lg p-0.5 lg:hidden"
    >
      {SECTIONS.map(({ id, title }, index) => {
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
              "text-ui focus-visible:outline-focus h-8 rounded-md font-medium transition-colors outline-none focus-visible:outline-2",
              selected
                ? "bg-raised text-fg-strong shadow-xs"
                : "text-fg-muted hover:text-fg-strong",
            )}
          >
            {title}
          </button>
        );
      })}
    </div>
  );
}
