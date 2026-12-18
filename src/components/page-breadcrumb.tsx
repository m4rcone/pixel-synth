import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { focusRing } from "@/components/ui/link-styles";
import { cn } from "@/lib/utils";

/** Where a detail page sits: its catalog, then the page itself. */
export function PageBreadcrumb({
  parent,
  page,
}: {
  parent: { label: string; href: string };
  page: string;
}) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="text-ui text-fg-muted flex items-center gap-1.5">
        <li className="flex items-center gap-1.5">
          <Link
            href={parent.href}
            className={cn(
              "hover:text-fg-strong rounded-sm transition-colors",
              focusRing,
            )}
          >
            {parent.label}
          </Link>
          <ChevronRight aria-hidden="true" className="size-3.5" />
        </li>
        <li>
          <span aria-current="page" className="text-fg">
            {page}
          </span>
        </li>
      </ol>
    </nav>
  );
}
