import type { ReactNode } from "react";
import { LanguageLink } from "@/components/language-link";
import { LocaleLink } from "@/components/locale-link";
import { Logo } from "@/components/logo";
import { MobileNav } from "@/components/mobile-nav";
import { Button } from "@/components/ui/button";
import { focusRing } from "@/components/ui/link-styles";
import type { Locale } from "@/i18n/locale";
import { BAR, BAR_ROOM, navItems, type NavId } from "@/lib/nav";
import { cn } from "@/lib/utils";

/**
 * The site's places as links. The current one is in ink, after a small
 * square; the others are graphite.
 */
export function NavLinks({
  locale,
  current,
  tight = false,
  className,
}: {
  locale: Locale;
  current?: NavId;
  /** Closer together, beside a page's tools (the editor's bar). */
  tight?: boolean;
  className?: string;
}) {
  return (
    <nav aria-label={BAR[locale].places} className={className}>
      <ul className={cn("flex items-center gap-1", !tight && "lg:gap-4")}>
        {navItems(locale).map((item) => {
          const active = item.id === current;
          return (
            <li key={item.id}>
              <LocaleLink
                locale={locale}
                href={item.href}
                note="tag"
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
              </LocaleLink>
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
  locale,
  current,
  children,
}: {
  locale: Locale;
  current?: NavId;
  /**
   * The page's own tools (the editor's), in place of the editor link: they
   * take a smaller bar, and their menu has the site's links there.
   */
  children?: ReactNode;
}) {
  const tools = children !== undefined;
  const t = BAR[locale];
  return (
    <header className="bg-surface border-line sticky top-0 z-30 border-b">
      <div
        className={cn(
          "relative flex h-(--header-height) items-center gap-2",
          tools ? "px-3 sm:px-4" : "px-page",
        )}
      >
        <LocaleLink
          locale={locale}
          href="/"
          aria-label={t.home}
          className={cn("-ml-1 shrink-0 rounded-md p-1", focusRing)}
        >
          <Logo wordmarkClassName={cn(tools && "max-md:sr-only")} />
        </LocaleLink>
        {tools && (
          <span
            aria-hidden="true"
            className={cn("bg-line mx-2 h-5 w-px", BAR_ROOM[locale].places)}
          />
        )}
        <NavLinks
          locale={locale}
          current={current}
          tight={tools}
          className={
            tools ? BAR_ROOM[locale].places : "max-md:hidden md:ml-4 lg:ml-8"
          }
        />
        <div className="xs:gap-1 flex min-w-0 flex-1 items-center justify-end gap-0.5 sm:gap-2">
          {children ?? (
            <>
              <LanguageLink
                locale={locale}
                className={cn(
                  "text-fg-muted hover:text-fg flex h-9 items-center rounded-md px-2 text-sm font-medium transition-colors max-md:hidden lg:mr-2",
                  focusRing,
                )}
              />
              <Button
                asChild
                size="sm"
                className="lg:h-10 lg:px-4.5 lg:text-sm"
              >
                <LocaleLink locale={locale} href="/editor">
                  {t.openEditor}
                </LocaleLink>
              </Button>
              <MobileNav
                locale={locale}
                current={current}
                className="md:hidden"
              />
            </>
          )}
        </div>
      </div>
    </header>
  );
}
