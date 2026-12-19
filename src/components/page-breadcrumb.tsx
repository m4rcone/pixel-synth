import { Fragment } from "react";
import Link from "next/link";
import { focusRing } from "@/components/ui/link-styles";
import { cn } from "@/lib/utils";

/** Where a detail page sits: its catalog (and section), then the page. */
export function PageBreadcrumb({
  trail,
  page,
}: {
  trail: { label: string; href: string }[];
  page: string;
}) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="text-readout text-fg-muted flex flex-wrap items-center gap-x-2 gap-y-1">
        {trail.map(({ label, href }) => (
          <Fragment key={href}>
            <li>
              <Link
                href={href}
                className={cn(
                  "hover:text-fg-strong rounded-sm transition-colors",
                  focusRing,
                )}
              >
                {label}
              </Link>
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
