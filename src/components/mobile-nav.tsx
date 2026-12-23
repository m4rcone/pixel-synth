"use client";

import { useState } from "react";
import { LanguageLink } from "@/components/language-link";
import { LocaleLink } from "@/components/locale-link";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { focusRing } from "@/components/ui/link-styles";
import type { Locale } from "@/i18n/locale";
import { BAR, navItems, type NavId } from "@/lib/nav";
import { cn } from "@/lib/utils";

/** Two bars: the menu that carries the site's places on phones. */
function MenuIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5" fill="none">
      <path d="M3 7h14M3 13h14" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

const row = cn(
  "hover:bg-hover flex h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors",
  focusRing,
);

/** The site's places, behind a menu button, where the bar has no room. */
export function MobileNav({
  locale,
  current,
  className,
}: {
  locale: Locale;
  current?: NavId;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const t = BAR[locale];
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={t.menu}
        className={cn(
          "text-fg hover:bg-hover grid size-10 shrink-0 place-items-center rounded-full transition-colors",
          focusRing,
          className,
        )}
      >
        <MenuIcon />
      </PopoverTrigger>
      <PopoverContent
        aria-label={t.menu}
        align="end"
        sideOffset={8}
        collisionPadding={8}
        className="w-56 p-1.5"
      >
        <nav aria-label={t.places}>
          <ul className="flex flex-col">
            {navItems(locale).map((item) => {
              const active = item.id === current;
              return (
                <li key={item.id}>
                  <LocaleLink
                    locale={locale}
                    href={item.href}
                    note="tag"
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(row, active ? "text-fg" : "text-fg-muted")}
                  >
                    <span
                      aria-hidden="true"
                      className={cn("size-1.25", active && "bg-fg")}
                    />
                    {item.label}
                  </LocaleLink>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="border-line mt-1.5 border-t pt-1.5">
          <LanguageLink
            locale={locale}
            className={cn(row, "text-fg-muted pl-6.75")}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
