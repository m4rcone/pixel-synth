import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { MobileNav } from "@/components/mobile-nav";
import { Button } from "@/components/ui/button";
import { focusRing } from "@/components/ui/link-styles";
import { NAV_ITEMS, type NavId } from "@/lib/nav";
import { cn } from "@/lib/utils";

export { NAV_ITEMS, type NavId };

/**
 * The site's places as links. The current one is in ink, after a small
 * square; the others are graphite.
 */
export function NavLinks({
  current,
  tight = false,
  className,
}: {
  current?: NavId;
  /** Closer together, beside a page's tools (the editor's bar). */
  tight?: boolean;
  className?: string;
}) {
  return (
    <nav aria-label="Primary" className={className}>
      <ul className={cn("flex items-center gap-1", !tight && "lg:gap-4")}>
        {NAV_ITEMS.map((item) => {
          const active = item.id === current;
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center gap-2 rounded-md px-2 text-sm font-medium transition-colors",
                  focusRing,
                  active ? "text-fg" : "text-fg-muted hover:text-fg",
                )}
              >
                {active && (
                  <span aria-hidden="true" className="bg-fg size-1.25" />
                )}
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * The top bar of every page: paper, a hairline below, sticky. The logo and
 * the site's places on the left; the page's tools (the editor's file, history
 * and Export) or the way into the editor on the right. Phones swap the
 * links for a menu.
 */
export function SiteHeader({
  current,
  nav = "always",
  children,
}: {
  current?: NavId;
  /**
   * Where the links show: from `md`, or from `lg` only (the editor's tools
   * take a smaller bar, and its own menu carries the links there).
   */
  nav?: "always" | "lg";
  /** The page's own tools, in place of the editor link. */
  children?: ReactNode;
}) {
  const tools = children !== undefined;
  return (
    <header className="bg-surface border-line sticky top-0 z-30 border-b">
      <div
        className={cn(
          "relative flex h-(--header-height) items-center gap-2",
          tools ? "px-3 sm:px-4" : "px-page",
        )}
      >
        <Link
          href="/"
          aria-label="PixelSynth home"
          className={cn("-ml-1 shrink-0 rounded-md p-1", focusRing)}
        >
          <Logo wordmarkClassName={cn(tools && "max-md:sr-only")} />
        </Link>
        {tools && (
          <span
            aria-hidden="true"
            className="bg-line mx-2 h-5 w-px max-lg:hidden"
          />
        )}
        <NavLinks
          current={current}
          tight={tools}
          className={cn(
            "max-md:hidden",
            !tools && "md:ml-4 lg:ml-8",
            nav === "lg" && "max-lg:hidden",
          )}
        />
        <div className="xs:gap-1 flex min-w-0 flex-1 items-center justify-end gap-0.5 sm:gap-2">
          {children ?? (
            <>
              <p className="text-fg-muted text-readout mr-4 max-xl:hidden">
                Runs in your browser · nothing is uploaded
              </p>
              <Button
                asChild
                size="sm"
                className="lg:h-10 lg:px-4.5 lg:text-sm"
              >
                <Link href="/editor">Open editor</Link>
              </Button>
              <MobileNav current={current} className="md:hidden" />
            </>
          )}
        </div>
      </div>
    </header>
  );
}
