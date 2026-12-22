"use client";

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type CSSProperties,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { flushSync } from "react-dom";
import { Chip } from "@/components/ui/chip";
import { hashTarget } from "@/lib/hash-target";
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
    const reveal = (hash: string) => {
      const target = hashTarget(hash);
      if (!target?.closest("section[hidden]")) return;
      flushSync(() => setSelected(null));
      target.scrollIntoView();
    };
    const onHashChange = () => reveal(window.location.hash);
    // Next follows the site's own links, without a hashchange.
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest("a");
      if (event.defaultPrevented && link?.pathname === window.location.pathname)
        reveal(link.hash);
    };
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("click", onClick);
    };
  }, [setSelected]);

  return <FilterContext value={state}>{children}</FilterContext>;
}

/** Where a page's entry in the browser's history keeps the option picked. */
const KEPT = "sectionFilter";

/**
 * One toggle per section, plus All; the sections stay in the page. Back on
 * it, or after a reload, the one picked still is.
 */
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

  // Before the browser goes back to the place one left: the page has to be
  // as long as it was.
  useLayoutEffect(() => {
    const kept = window.history.state?.[KEPT];
    if (options.some(({ id }) => id === kept)) setSelected(kept);
    // Only as the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function pick(id: string | null) {
    setSelected(id);
    window.history.replaceState({ ...window.history.state, [KEPT]: id }, "");
  }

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
        <Chip pressed={!selected} onClick={() => pick(null)}>
          All {total !== undefined && <Count>{total}</Count>}
        </Chip>
        {options.map((option) => (
          <Chip
            key={option.id}
            pressed={selected === option.id}
            onClick={() => pick(option.id)}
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
