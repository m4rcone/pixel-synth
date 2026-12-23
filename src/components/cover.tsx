import type { ReactNode } from "react";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import type { Locale } from "@/i18n/locale";
import { fitTitle } from "@/lib/fit-title";

/**
 * The top of a page about one thing: what it is and how to try it on the
 * left, a picture of it as tall as the window on the right, cut by the
 * page's edge. On a phone the picture comes first.
 */
export function Cover({
  locale,
  trail,
  page,
  heading,
  lead,
  actions,
  note,
  children,
}: {
  locale: Locale;
  trail: { label: string; href: string }[];
  /** The page's name at the end of its trail. */
  page: string;
  heading: string;
  lead: ReactNode;
  /** Buttons. */
  actions: ReactNode;
  /** What they do, in a line. */
  note?: string;
  /** The picture: something that fills an `h-cover` box. */
  children: ReactNode;
}) {
  return (
    <header className="lg:pl-page lg:grid lg:grid-cols-12 lg:gap-x-6">
      <div className="lg:order-last lg:col-span-7">{children}</div>
      <div className="max-lg:px-page flex flex-col gap-8 pt-5 lg:col-span-5 lg:justify-between lg:pt-8 lg:pr-10 lg:pb-14">
        <PageBreadcrumb locale={locale} trail={trail} page={page} />
        <div className="@container flex flex-col gap-6">
          <h1
            tabIndex={-1}
            style={fitTitle([heading])}
            className="font-display text-display-fit text-balance focus:outline-hidden"
          >
            {heading}
          </h1>
          <p className="text-body text-fg-muted max-w-xl">{lead}</p>
          <div className="flex flex-wrap gap-3">{actions}</div>
          {note && <p className="text-fg-muted text-sm">{note}</p>}
        </div>
      </div>
    </header>
  );
}
