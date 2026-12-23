"use client";

import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { LANG, LANGUAGE_NAMES, type Locale } from "@/i18n/locale";
import { pageIn } from "@/i18n/paths";

/**
 * The same page in the other language, by its code, with its name for who
 * hears it. Nobody is sent from one to the other by their browser's settings
 * or their country: this link is how to change. A plain one, for the
 * languages are documents apart.
 */
export function LanguageLink({
  locale,
  ...props
}: {
  /** The language of this page. */
  locale: Locale;
} & Omit<ComponentProps<"a">, "href" | "children">) {
  const pathname = usePathname();
  const other = locale === "en" ? "pt-br" : "en";
  return (
    <a
      href={pageIn(other, pathname)}
      hrefLang={LANG[other]}
      lang={LANG[other]}
      // The 404's, drawn once for every address that leads nowhere.
      suppressHydrationWarning
      {...props}
    >
      {other}
      <span className="sr-only">{` (${LANGUAGE_NAMES[other]})`}</span>
    </a>
  );
}
