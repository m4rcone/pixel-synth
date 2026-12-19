"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { flushSync } from "react-dom";
import { focusRing } from "@/components/ui/link-styles";
import { cn } from "@/lib/utils";

type Family = { id: string; name: string; count: number };

const FilterContext = createContext<
  [string | null, Dispatch<SetStateAction<string | null>>]
>([null, () => {}]);

/** Shows every family, or only the one picked in the bar. */
export function FamilyFilter({ children }: { children: ReactNode }) {
  const state = useState<string | null>(null);
  const setSelected = state[1];

  // A link to a card the filter hides shows every family again.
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

/** One toggle per family, plus All; the sections stay in the page. */
export function FamilyFilterBar({
  families,
  total,
}: {
  families: Family[];
  total: number;
}) {
  const [selected, setSelected] = useContext(FilterContext);
  const shown = families.find((family) => family.id === selected);

  return (
    <div className="border-line border-y">
      <div
        role="group"
        aria-label="Show algorithms"
        // Scrolls sideways on phones, edge to edge.
        className="px-page flex gap-2 overflow-x-auto py-4"
      >
        <Chip pressed={!selected} onClick={() => setSelected(null)}>
          All <Count>{total}</Count>
        </Chip>
        {families.map((family) => (
          <Chip
            key={family.id}
            pressed={selected === family.id}
            onClick={() => setSelected(family.id)}
          >
            {family.name} <Count>{family.count}</Count>
          </Chip>
        ))}
      </div>
      <p role="status" className="sr-only">
        {shown &&
          `Showing the ${shown.count} ${shown.name.toLowerCase()} algorithms`}
      </p>
    </div>
  );
}

/** A family's section, hidden while another family is picked. */
export function FamilySection({
  id,
  className,
  children,
}: {
  id: string;
  className?: string;
  children: ReactNode;
}) {
  const [selected] = useContext(FilterContext);
  return (
    <section
      id={`family-${id}`}
      aria-labelledby={`family-${id}-heading`}
      hidden={selected !== null && selected !== id}
      className={className}
    >
      {children}
    </section>
  );
}

function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "text-label flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 whitespace-nowrap transition-colors",
        // The pressed chip is a scrap of the light slab: ink on paper.
        pressed ? "inverse border-transparent" : "border-line hover:border-fg",
        focusRing,
      )}
    >
      {children}
    </button>
  );
}

function Count({ children }: { children: ReactNode }) {
  return <span className="text-readout text-fg-muted">{children}</span>;
}
