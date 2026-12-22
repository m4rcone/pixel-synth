"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { focusRing } from "@/components/ui/link-styles";
import { NAV_ITEMS, type NavId } from "@/lib/nav";
import { cn } from "@/lib/utils";

/** Two bars: the menu that carries the site's places on phones. */
function MenuIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5" fill="none">
      <path d="M3 7h14M3 13h14" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

/** The site's places, behind a menu button, where the bar has no room. */
export function MobileNav({
  current,
  className,
}: {
  current?: NavId;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label="Menu"
        className={cn(
          "text-fg hover:bg-hover grid size-10 shrink-0 place-items-center rounded-full transition-colors",
          focusRing,
          className,
        )}
      >
        <MenuIcon />
      </PopoverTrigger>
      <PopoverContent
        aria-label="Menu"
        align="end"
        sideOffset={8}
        collisionPadding={8}
        className="w-56 p-1.5"
      >
        <nav aria-label="Primary">
          <ul className="flex flex-col">
            {NAV_ITEMS.map((item) => {
              const active = item.id === current;
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "hover:bg-hover flex h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors",
                      focusRing,
                      active ? "text-fg" : "text-fg-muted",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn("size-1.25", active && "bg-fg")}
                    />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </PopoverContent>
    </Popover>
  );
}
