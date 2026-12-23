import { Fragment } from "react";
import { LocaleLink } from "@/components/locale-link";
import { focusRing } from "@/components/ui/link-styles";
import type { Locale } from "@/i18n/locale";
import { shellTexts } from "@/i18n/pages";
import { cn } from "@/lib/utils";

/** Where a detail page sits: its catalog (and section), then the page. */
export function PageBreadcrumb({
  locale,
  trail,
  page,
}: {
  locale: Locale;
  trail: { label: string; href: string }[];
  page: string;
}) {
  return (
    <nav aria-label={shellTexts(locale).breadcrumb}>
      <ol className="text-ui text-fg-muted flex flex-wrap items-center gap-x-2 gap-y-1">
        {trail.map(({ label, href }) => (
          <Fragment key={href}>
            <li>
              <LocaleLink
                locale={locale}
                href={href}
                className={cn(
                  "hover:text-fg-strong rounded-sm transition-colors",
                  focusRing,
                )}
              >
                {label}
              </LocaleLink>
            </li>
            <li aria-hidden="true">/</li>
          </Fragment>
        ))}
        <li>
          <span aria-current="page" className="text-fg">
            {page}
          </span>
        </li>
      </ol>
    </nav>
  );
}
