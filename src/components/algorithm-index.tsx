"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CrispPicture } from "@/components/crisp-picture";
import { LocaleLink } from "@/components/locale-link";
import { focusRing, textLink } from "@/components/ui/link-styles";
import { useLocale } from "@/i18n/texts";
import { pictureLoaded } from "@/lib/picture-url";
import { cn } from "@/lib/utils";

export type IndexEntry = {
  slug: string;
  name: string;
  /** "Robert W. Floyd and Louis Steinberg, 1976", or what is known of it. */
  origin: string;
  year: string | null;
  /** Its place in the swatches' sprite. */
  swatch: number;
  picture: { src: string; alt: string };
  /** The editor on the same picture, through it. */
  tryHref: string;
};

export type IndexFamily = { id: string; name: string; entries: IndexEntry[] };

/** The line of the window whose row a touch screen shows, from its top. */
const READING_LINE = 0.72;

/**
 * Every algorithm as the editor lists them, beside one portrait: the row
 * pointed at, focused or, where nothing hovers, scrolled past the reading
 * line is the one the portrait is drawn with. A row leads to the
 * algorithm's page.
 */
export function AlgorithmIndex({
  families,
  size,
  swatches,
  open,
  children,
}: {
  families: IndexFamily[];
  /** The portraits' size. */
  size: { width: number; height: number };
  /** The sprite of gray ramps, one per algorithm. */
  swatches: { src: string; width: number; height: number };
  /** What the link to the editor says. */
  open: string;
  /** The title, above the portrait. */
  children?: ReactNode;
}) {
  const locale = useLocale();
  const entries = families.flatMap((family) => family.entries);
  const [active, setActive] = useState(entries[0].slug);
  // The portrait follows once its picture is here, so none flashes empty.
  const [shown, setShown] = useState(entries[0]);
  const latest = useRef(active);
  const list = useRef<HTMLDivElement>(null);

  async function look(entry: IndexEntry) {
    if (latest.current === entry.slug) return;
    latest.current = entry.slug;
    setActive(entry.slug);
    await pictureLoaded(entry.picture.src);
    if (latest.current === entry.slug) setShown(entry);
  }

  // Without a pointer that hovers, the row crossing the reading line.
  const onRow = useRef(look);
  useEffect(() => {
    onRow.current = look;
  });
  useEffect(() => {
    if (!list.current || window.matchMedia("(hover: hover)").matches) return;
    const line = `-${READING_LINE * 100}% 0px -${(1 - READING_LINE) * 100 - 0.1}% 0px`;
    const observer = new IntersectionObserver(
      (rows) => {
        const row = rows.find(({ isIntersecting }) => isIntersecting);
        const slug = row && (row.target as HTMLElement).dataset.algorithm;
        const entry = entries.find((candidate) => candidate.slug === slug);
        if (entry) onRow.current(entry);
      },
      { rootMargin: line },
    );
    for (const row of list.current.querySelectorAll("[data-algorithm]")) {
      observer.observe(row);
    }
    return () => observer.disconnect();
    // The rows are the page's own: they never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="grid grid-cols-1 gap-x-16 gap-y-8 lg:grid-cols-12">
      <div className="contents lg:col-span-6 lg:flex lg:flex-col lg:gap-12">
        {children}
        <figure className="sticky-specimen flex flex-col gap-4">
          <CrispPicture
            src={shown.picture.src}
            alt={shown.picture.alt}
            {...size}
            focus={{ x: 0.3, y: 0.4 }}
            className="h-specimen"
          />
          <figcaption className="bg-surface flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 max-lg:pb-3">
            <span>
              <span className="font-semibold">{shown.name}</span>
              <span className="text-fg-muted text-sm max-sm:hidden">
                {" "}
                {shown.origin}
              </span>
            </span>
            <LocaleLink
              locale={locale}
              href={shown.tryHref}
              className={cn(textLink, "text-sm")}
            >
              {open}
            </LocaleLink>
          </figcaption>
        </figure>
      </div>

      <div ref={list} className="flex flex-col gap-9 lg:col-span-6">
        {families.map((family) => (
          <section key={family.id} aria-labelledby={`family-${family.id}`}>
            <h3
              id={`family-${family.id}`}
              className="text-section text-fg-muted pb-2.5"
            >
              {family.name}
            </h3>
            <ul className="border-line border-b">
              {family.entries.map((entry) => (
                <li
                  key={entry.slug}
                  data-algorithm={entry.slug}
                  className="border-line border-t"
                >
                  <LocaleLink
                    locale={locale}
                    href={`/algorithms/${entry.slug}`}
                    note="none"
                    onPointerEnter={(event) =>
                      event.pointerType === "mouse" && look(entry)
                    }
                    onFocus={() => look(entry)}
                    className={cn(
                      // One line tall: on a narrow phone, a year with no room
                      // beside a long name falls to a second one, unseen.
                      "group flex h-12 flex-wrap justify-between gap-x-4 overflow-hidden transition-colors",
                      active === entry.slug ? "text-fg" : "text-fg-muted",
                      focusRing,
                    )}
                  >
                    <span className="flex h-12 max-w-full items-center gap-4">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "pixelated h-6 w-12 shrink-0 transition-opacity",
                          active !== entry.slug && "opacity-60",
                        )}
                        style={{
                          backgroundImage: `url(${swatches.src})`,
                          backgroundPositionY: -entry.swatch * swatches.height,
                        }}
                      />
                      <span className="font-display text-heading truncate">
                        {entry.name}
                      </span>
                    </span>
                    {entry.year && (
                      <span className="text-readout flex h-12 items-center whitespace-nowrap">
                        {entry.year}
                      </span>
                    )}
                  </LocaleLink>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
