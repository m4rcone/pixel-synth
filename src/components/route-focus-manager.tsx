"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { englishPath } from "@/i18n/paths";
import { hashTarget } from "@/lib/hash-target";

/**
 * Takes the focus along when a link inside the site opens a page, as a
 * browser does between pages of its own: to what the address points at, or to
 * the title; on the way back, to the link that was followed. The place on the
 * page is not its business: Next opens one at its top or its anchor, and the
 * browser goes back to where it was left. Only the editor always opens at
 * its top, its canvas in view.
 */
export function RouteFocusManager() {
  const pathname = usePathname();
  const last = useRef(pathname);
  /** The page each one was left for, by a link. */
  const followed = useRef(new Map<string, string>());
  /** Whether the browser's Back or Forward is what changes the page. */
  const traversing = useRef(false);

  useEffect(() => {
    const note = () => {
      traversing.current = window.location.pathname !== last.current;
    };
    // Ahead of Next's own listener, which may render the page right away.
    window.addEventListener("popstate", note, true);
    return () => window.removeEventListener("popstate", note, true);
  }, []);

  useEffect(() => {
    const left = last.current;
    if (left === pathname) return;
    last.current = pathname;
    if (!traversing.current) followed.current.set(left, pathname);
    const returned =
      traversing.current && followed.current.get(pathname) === left;
    traversing.current = false;

    requestAnimationFrame(() => {
      const main = document.getElementById("main-content");
      const anchor = hashTarget();
      if (anchor && !anchor.hasAttribute("tabindex")) anchor.tabIndex = -1;
      const targets = [
        returned && main?.querySelector<HTMLElement>(`a[href="${left}"]`),
        anchor,
        main?.querySelector("h1"),
        main,
      ];
      for (const target of targets) {
        if (!target) continue;
        target.focus({ preventScroll: englishPath(pathname) !== "/editor" });
        // One that isn't shown (in a closed answer, say) doesn't take it.
        if (document.activeElement === target) return;
      }
    });
  }, [pathname]);

  return null;
}
