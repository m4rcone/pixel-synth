import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { useEditorTexts } from "@/i18n/texts";

/**
 * Options one click away. Closed, the fold still says how many of them are
 * set, so a change it hides is never a surprise.
 */
export function Fold({
  title,
  about,
  changed,
  children,
}: {
  title: string;
  /** "for the dither": read after the title by screen readers. */
  about?: string;
  /** How many of the options are away from their default. */
  changed: number;
  children: ReactNode;
}) {
  const { controls } = useEditorTexts();
  return (
    <details className="group">
      <summary className="text-label text-fg-muted hover:text-fg-strong focus-visible:outline-focus flex h-8 cursor-pointer list-none items-center gap-2 rounded-md transition-colors focus-visible:outline-2">
        <ChevronRight
          aria-hidden="true"
          className="size-3.5 transition-transform group-open:rotate-90 motion-reduce:transition-none"
        />
        <span>
          {title}
          {about && <span className="sr-only"> {about}</span>}
        </span>
        {changed > 0 && (
          <span className="text-fg ml-auto">{controls.changed(changed)}</span>
        )}
      </summary>
      <div className="flex flex-col gap-4 pt-3 pb-1">{children}</div>
    </details>
  );
}
