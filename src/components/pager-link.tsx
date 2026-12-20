import Link from "next/link";
import { focusRing } from "@/components/ui/link-styles";
import { cn } from "@/lib/utils";

/** One end of the pager under a detail page: back to its library, or on. */
export function PagerLink({
  href,
  caption,
  name,
  alignEnd = false,
}: {
  href: string;
  caption: string;
  name: string;
  alignEnd?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col gap-2 py-8 md:py-12",
        alignEnd &&
          "max-sm:border-line max-sm:border-t sm:items-end sm:text-right",
        focusRing,
      )}
    >
      <span className="text-readout text-fg-muted">{caption}</span>
      <span className="font-display text-heading group-hover:text-fg-strong transition-colors">
        {name}
      </span>
    </Link>
  );
}
