"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { LANG, localeOf, type Locale } from "@/i18n/locale";

const stays = () => () => {};

/** The address asked for; empty in the page as the server sends it. */
const useAddress = () =>
  useSyncExternalStore(
    stays,
    () => window.location.pathname,
    () => "",
  );

/**
 * The 404 in the language of the address that leads nowhere. One page
 * answers for every such address, so only the browser knows which it was:
 * the page arrives in English, and under /pt-br it waits, hidden, for this
 * (see global-not-found.tsx).
 */
export function NotFoundIn({
  pages,
}: {
  pages: Record<Locale, { title: string; page: ReactNode }>;
}) {
  const locale = localeOf(useAddress());
  const { title, page } = pages[locale];
  useEffect(() => {
    const { documentElement: html } = document;
    html.lang = LANG[locale];
    html.style.visibility = "";
  }, [locale]);
  return (
    <>
      {/* Not the metadata's: React would write that one back in English. */}
      <title>{title}</title>
      {page}
    </>
  );
}

/** The address that leads nowhere, as the visitor typed or followed it. */
export function RequestedPath({ className }: { className?: string }) {
  const path = useAddress();
  let shown = path;
  try {
    shown = decodeURIComponent(path);
  } catch {
    // Not an encoded address: as it is.
  }
  return (
    <p id="requested-path" className={className}>
      {/* A space until the browser knows it, so nothing moves. */}
      {shown || "\u00a0"}
    </p>
  );
}
