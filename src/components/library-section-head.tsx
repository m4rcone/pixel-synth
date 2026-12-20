import type { ReactNode } from "react";

/**
 * The head of a section of a library page: its number, name and count over
 * a rule, the description beside them from lg.
 */
export function LibrarySectionHead({
  id,
  number,
  name,
  count,
  noun,
  children,
}: {
  /** The heading's id. */
  id: string;
  number: number;
  name: string;
  count: number;
  /** What the count counts, for screen readers: "algorithms". */
  noun: string;
  /** The description. */
  children: ReactNode;
}) {
  return (
    <div className="border-fg grid gap-4 border-b pb-6 lg:grid-cols-12 lg:items-end lg:gap-8">
      <h2 id={id} className="flex items-baseline gap-3 lg:col-span-7">
        <span aria-hidden="true" className="text-readout text-fg-muted">
          {String(number).padStart(2, "0")}
        </span>
        <span className="font-display text-title">{name}</span>
        <span className="text-readout text-fg-muted">
          <span className="sr-only">, </span>
          {count}
          <span className="sr-only"> {noun}</span>
        </span>
      </h2>
      <p className="text-fg-muted leading-relaxed lg:col-span-4 lg:col-start-9">
        {children}
      </p>
    </div>
  );
}
