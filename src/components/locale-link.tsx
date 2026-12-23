import Link from "next/link";
import type { ComponentProps } from "react";
import type { Locale } from "@/i18n/locale";
import { localePath } from "@/i18n/paths";

/**
 * A link inside the site. `href` is the page's English address, and it opens
 * in the language of the page it is on.
 */
export function LocaleLink({
  locale,
  href,
  ...props
}: {
  locale: Locale;
  href: string;
} & Omit<ComponentProps<"a">, "href">) {
  return <Link href={localePath(locale, href)} {...props} />;
}
