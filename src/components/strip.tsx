"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useSiteTexts } from "@/i18n/texts";

/**
 * A titled row of works wider than the page: swiped or scrolled sideways,
 * with a button each way from lg, while there is more to see that way.
 */
export function Strip({
  id,
  title,
  children,
}: {
  /** The heading's id. */
  id: string;
  title: string;
  /** The items: `li` elements. */
  children: ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [more, setMore] = useState({ before: false, after: false });
  const reducedMotion = usePrefersReducedMotion();
  const t = useSiteTexts().strip;

  useEffect(() => {
    const row = list.current;
    if (!row) return;
    const look = () => {
      const { scrollLeft, scrollWidth, clientWidth } = row;
      const before = scrollLeft > 1;
      const after = scrollLeft + clientWidth < scrollWidth - 1;
      setMore((now) =>
        now.before === before && now.after === after ? now : { before, after },
      );
    };
    const observer = new ResizeObserver(look);
    observer.observe(row);
    row.addEventListener("scroll", look, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", look);
    };
  }, []);

  const go = (way: 1 | -1) =>
    list.current?.scrollBy({
      left: way * list.current.clientWidth * 0.7,
      behavior: reducedMotion ? "auto" : "smooth",
    });

  return (
    <section aria-labelledby={id}>
      <div className="px-page mb-10 flex items-end justify-between gap-6 lg:mb-14">
        <h2 id={id} className="font-display text-title">
          {title}
        </h2>
        {(more.before || more.after) && (
          <div className="flex gap-2 max-lg:hidden">
            <Button
              variant="outline"
              size="icon-lg"
              aria-label={t.back}
              aria-disabled={!more.before}
              className="aria-disabled:opacity-40"
              onClick={() => go(-1)}
            >
              <ArrowLeft aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="icon-lg"
              aria-label={t.on}
              aria-disabled={!more.after}
              className="aria-disabled:opacity-40"
              onClick={() => go(1)}
            >
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
      <ul ref={list} className="strip px-page">
        {children}
      </ul>
    </section>
  );
}
