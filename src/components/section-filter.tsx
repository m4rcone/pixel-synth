"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type CSSProperties,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { flushSync } from "react-dom";
import { Chip } from "@/components/ui/chip";
import { cn } from "@/lib/utils";

type FilterOption = {
  /** The `value` of the section it shows. */
  id: string;
  name: string;
  count: number;
  /** Announced once picked: "Showing the 7 ordered algorithms". */
  status: string;
};

const FilterContext = createContext<
  [string | null, Dispatch<SetStateAction<string | null>>]
>([null, () => {}]);

/**
 * Shows every section of a library page (algorithm families, palette
 * groups), or only the one picked in the bar.
 */
export function SectionFilter({ children }: { children: ReactNode }) {
  const state = useState<string | null>(null);
  const setSelected = state[1];

  // A link to something the filter hides shows every section again.
  useEffect(() => {
    const reveal = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const target = id && document.getElementById(id);
      if (!target || !target.closest("section[hidden]")) return;
      flushSync(() => setSelected(null));
      target.scrollIntoView();
    };
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [setSelected]);

  return <FilterContext value={state}>{children}</FilterContext>;
}

/** One toggle per section, plus All; the sections stay in the page. */
export function SectionFilterBar({
  label,
  options,
  total,
  note,
}: {
  /** Accessible name of the toggles: "Show algorithms". */
  label: string;
  options: FilterOption[];
  /** Shown beside All. */
  total?: number;
  /** A remark at the end of the bar, from lg. */
  note?: ReactNode;
}) {
  const [selected, setSelected] = useContext(FilterContext);
  const shown = options.find((option) => option.id === selected);

  return (
    <div className="border-line flex items-center border-y">
      <div
        role="group"
        aria-label={label}
        // Scrolls sideways on phones, edge to edge.
        className={cn(
          "pl-page pr-page flex min-w-0 flex-1 gap-2 overflow-x-auto py-4",
          note && "lg:pr-6",
        )}
      >
        <Chip pressed={!selected} onClick={() => setSelected(null)}>
          All {total !== undefined && <Count>{total}</Count>}
        </Chip>
        {options.map((option) => (
          <Chip
            key={option.id}
            pressed={selected === option.id}
            onClick={() => setSelected(option.id)}
          >
            {option.name} <Count>{option.count}</Count>
          </Chip>
        ))}
      </div>
      {note && (
        <p className="text-readout text-fg-muted pr-page shrink-0 max-lg:hidden">
          {note}
        </p>
      )}
      <p role="status" className="sr-only">
        {shown?.status}
      </p>
    </div>
  );
}

/**
 * A section shown while All or its own option is picked. Its heading's id
 * is `<id>-heading`.
 */
export function FilterSection({
  id,
  value,
  className,
  children,
}: {
  id: string;
  /** The option that shows it. */
  value: string;
  className?: string;
  children: ReactNode;
}) {
  const [selected] = useContext(FilterContext);
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      hidden={selected !== null && selected !== value}
      className={className}
    >
      {children}
    </section>
  );
}

/**
 * An item of one list the bar filters (the gallery's works), shown while
 * All or its own option is picked.
 */
export function FilterItem({
  value,
  className,
  style,
  children,
}: {
  /** The option that shows it. */
  value: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const [selected] = useContext(FilterContext);
  return (
    <li
      hidden={selected !== null && selected !== value}
      className={className}
      style={style}
    >
      {children}
    </li>
  );
}

function Count({ children }: { children: ReactNode }) {
  return <span className="text-readout text-fg-muted">{children}</span>;
}
