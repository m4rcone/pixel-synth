"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useEditorState } from "@/contexts/editor-context";
import { useStudioTexts } from "@/i18n/texts";
import { keepsWork } from "@/lib/nav";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/** The link a click would follow in this tab, if it would. */
function followedLink(event: MouseEvent): HTMLAnchorElement | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  // Held to open a tab or a window, or to download.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  const link =
    event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(link instanceof HTMLAnchorElement)) return null;
  const elsewhere = link.target !== "" && link.target !== "_self";
  return elsewhere || link.hasAttribute("download") ? null : link;
}

/**
 * The Navigation API, where a page can hold the browser's Back with it: in
 * Chromium. Safari has the API too, but there a held Back leaves the
 * browser's own history a step behind the page's (26.4), and the next one
 * goes to the wrong place.
 */
const holdableNavigation = () =>
  "navigation" in window && "userAgentData" in navigator
    ? window.navigation
    : null;

/**
 * Asks before the visitor leaves work behind: their own image, or
 * adjustments, not saved since (an untouched sample needs no question).
 * Pages of the studio share the editor's state (its providers live in their
 * layout), so moving between them asks nothing. Three ways out drop it:
 *
 * - a link to another page of the site (the logo, Privacy), or to the same
 *   one in another language, which is a document of its own;
 * - the browser's Back and Forward to one, where a page can hold them (see
 *   {@link holdableNavigation}; elsewhere they leave unasked);
 * - reload, tab close and other sites, where only the browser can ask, in
 *   its own words (`returnValue` is still needed for it to ask everywhere).
 */
export function UnsavedChangesGuard() {
  const t = useStudioTexts().leave;
  const { unsaved } = useEditorState();
  const router = useRouter();
  const here = usePathname();
  // The way out on hold while the question is open.
  const [open, setOpen] = useState(false);
  const leave = useRef<(() => void) | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  // The visitor chose to go: nothing asks again on the way.
  const leaving = useRef(false);

  useEffect(() => {
    if (!unsaved) return;
    leaving.current = false;

    const ask = (from: Element | null, go: () => void) => {
      leave.current = go;
      returnFocus.current = from instanceof HTMLElement ? from : null;
      setOpen(true);
    };

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (leaving.current) return;
      event.preventDefault();
      event.returnValue = "";
    };

    // Before the link's own handler, which follows no prevented click.
    const onClick = (event: MouseEvent) => {
      // Still here after choosing to go: the question stands again.
      leaving.current = false;
      const link = followedLink(event);
      if (!link) return;
      const { origin, pathname, search, hash } = new URL(link.href);
      if (origin !== window.location.origin || keepsWork(here, pathname)) {
        return;
      }
      event.preventDefault();
      // To a page in another language, the router loads the document.
      ask(link, () => router.push(`${pathname}${search}${hash}`));
    };

    const navigation = holdableNavigation();
    const onNavigate = (event: NavigateEvent) => {
      if (leaving.current || event.navigationType !== "traverse") return;
      const { key, url, sameDocument } = event.destination;
      // Out of this document, the browser asks.
      if (!event.cancelable || !sameDocument) return;
      if (keepsWork(here, new URL(url).pathname)) return;
      event.preventDefault();
      ask(document.activeElement, () => navigation?.traverseTo(key));
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    navigation?.addEventListener("navigate", onNavigate);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
      navigation?.removeEventListener("navigate", onNavigate);
    };
  }, [unsaved, router, here]);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogContent
        // Opened by no trigger of its own: back to the link, or wherever the
        // focus was when Back was pressed.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (!leaving.current) returnFocus.current?.focus();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{t.title}</AlertDialogTitle>
          <AlertDialogDescription>{t.text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t.stay}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              leaving.current = true;
              leave.current?.();
            }}
          >
            {t.leave}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
