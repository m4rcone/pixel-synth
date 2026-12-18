import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { focusRing } from "@/components/ui/link-styles";
import { cn } from "@/lib/utils";

/** The site's three places, in the order every page lists them. */
export const NAV_ITEMS = [
  { id: "editor", label: "Editor", href: "/editor" },
  { id: "algorithms", label: "Algorithms", href: "/algorithms" },
  { id: "palettes", label: "Palettes", href: "/palettes" },
] as const;

export type NavId = (typeof NAV_ITEMS)[number]["id"];

const navLink = cn(
  "text-ui flex h-9 items-center rounded-md px-2.5 font-medium transition-colors sm:px-3",
  focusRing,
);

/** The three places as links; the current one is marked for everyone. */
export function NavLinks({
  current,
  className,
}: {
  current?: NavId;
  className?: string;
}) {
  return (
    <nav aria-label="Primary" className={className}>
      <ul className="flex items-center gap-0.5">
        {NAV_ITEMS.map((item) => {
          const active = item.id === current;
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  navLink,
                  active
                    ? "bg-sunken text-fg-strong"
                    : "text-fg-muted hover:bg-hover hover:text-fg-strong",
                )}
              >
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
 * The top bar of every page: a sheet laid over the board, sticky. The logo
 * and the three places on the left; the page's tools (the editor's file,
 * history and Export) or the way into the editor on the right.
 */
export function SiteHeader({
  current,
  nav = "always",
  children,
}: {
  current?: NavId;
  /**
   * Where the links show: always, or from `lg` only (the editor's tools
   * take a phone's bar, and its menu carries the links there).
   */
  nav?: "always" | "lg";
  /** The page's own tools, in place of the editor link. */
  children?: ReactNode;
}) {
  return (
    // As tall as --header-height: the bar and the board around it, which
    // covers what scrolls beneath.
    <header className="bg-board sticky top-0 z-30 p-2 sm:p-4">
      <div className="sheet shadow-panel flex h-12 items-center gap-1 rounded-xl pr-1.5 pl-3 sm:h-13 sm:gap-2 sm:pr-2 sm:pl-4">
        <Link
          href="/"
          aria-label="PixelSynth home"
          className={cn("-ml-1 rounded-md p-1", focusRing)}
        >
          <Logo wordmarkClassName="max-md:sr-only" />
        </Link>
        <span
          aria-hidden="true"
          className={cn(
            "bg-line mx-1 h-5 w-px sm:mx-2",
            nav === "lg" && "max-lg:hidden",
          )}
        />
        <NavLinks
          current={current}
          className={cn(nav === "lg" && "max-lg:hidden")}
        />
        <div className="flex min-w-0 flex-1 items-center justify-end gap-1 sm:gap-2">
          {children ?? (
            <>
              <p className="text-fg-muted text-ui mr-2 max-xl:hidden">
                Runs in your browser · nothing is uploaded
              </p>
              <Button asChild className="max-sm:hidden">
                <Link href="/editor">Open editor</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
