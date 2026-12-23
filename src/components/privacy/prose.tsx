import type { ReactNode } from "react";
import { CookieSettingsButton } from "@/components/analytics-consent";
import { textLink } from "@/components/ui/link-styles";
import type { Locale } from "@/i18n/locale";
import { shellTexts, siteTexts } from "@/i18n/pages";
import { analyticsEnabled } from "@/lib/analytics";
import { cn } from "@/lib/utils";

/** What the privacy page's texts are written with, in any language. */

export function P({ children }: { children: ReactNode }) {
  return <p className="text-body text-fg-muted">{children}</p>;
}

export function List({ items }: { items: readonly string[] }) {
  return (
    <ul className="text-body text-fg-muted marker:text-fg-subtle list-disc space-y-1 pl-6">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function Code({ children }: { children: string }) {
  return <code className="text-fg font-mono text-sm">{children}</code>;
}

export function ExternalLink({
  locale,
  href,
  children,
}: {
  locale: Locale;
  href: string;
  children: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={textLink}
    >
      {children}
      <span className="sr-only"> {shellTexts(locale).newTab}</span>
    </a>
  );
}

/** The way back to the cookie banner, or its name where there is none. */
export function CookieSettings({ locale }: { locale: Locale }) {
  return analyticsEnabled() ? (
    <CookieSettingsButton className={cn(textLink, "cursor-pointer")} />
  ) : (
    siteTexts(locale).consent.settings
  );
}
