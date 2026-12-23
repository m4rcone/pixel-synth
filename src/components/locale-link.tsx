import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { LANG, type Locale } from "@/i18n/locale";
import { isTranslated, localePath } from "@/i18n/paths";
import { cn } from "@/lib/utils";

/** "In English", on the pages in another language. */
const IN_ENGLISH: Record<Exclude<Locale, "en">, string> = {
  "pt-br": "em inglês",
};

/**
 * Says that what a link leads to is in English: in words, or as a tag where
 * there is no room for them (the bar), with the words for screen readers.
 */
export function InEnglish({
  locale,
  tag = false,
  className,
}: {
  locale: Locale;
  tag?: boolean;
  className?: string;
}) {
  if (locale === "en") return null;
  const words = IN_ENGLISH[locale];
  if (!tag) return <span className={className}> ({words})</span>;
  return (
    <>
      {" "}
      <span
        aria-hidden="true"
        className={cn("text-hint text-fg-muted", className)}
      >
        EN
      </span>
      <span className="sr-only"> ({words})</span>
    </>
  );
}

/**
 * A link inside the site. `href` is the page's English address, and it opens
 * in the page's own language; where that page is only in English, it says so
 * and opens as a page of another site would: the languages are documents
 * apart.
 */
export function LocaleLink({
  locale,
  href,
  note = "words",
  children,
  ...props
}: {
  locale: Locale;
  href: string;
  /** How it says that its page is in English; "none" where others do. */
  note?: "words" | "tag" | "none";
  children: ReactNode;
} & Omit<ComponentProps<"a">, "href">) {
  if (isTranslated(locale, href)) {
    return (
      <Link href={localePath(locale, href)} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} hrefLang={LANG.en} {...props}>
      {children}
      {note !== "none" && <InEnglish locale={locale} tag={note === "tag"} />}
    </a>
  );
}
