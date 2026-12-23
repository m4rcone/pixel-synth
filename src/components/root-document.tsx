import { Analytics } from "@vercel/analytics/next";
import type { ReactNode } from "react";
import { AnalyticsConsent } from "@/components/analytics-consent";
import { PageTransition } from "@/components/page-transition";
import { RouteFocusManager } from "@/components/route-focus-manager";
import { LANG, type Locale } from "@/i18n/locale";
import { shellTexts } from "@/i18n/pages";
import { analyticsEnabled } from "@/lib/analytics";
import { fontVariables } from "@/lib/fonts";

/**
 * The document around the pages of a language: each has a root layout of its
 * own (app/(en), app/pt-br), so `lang` is right from the first byte and a
 * link from one to the other loads the page again. The language's texts go
 * between this and its {@link SiteFrame}.
 */
export function RootDocument({
  locale,
  mayChange,
  children,
}: {
  locale: Locale;
  /** The browser may set another language before React arrives: the 404's. */
  mayChange?: boolean;
  children: ReactNode;
}) {
  return (
    <html
      lang={LANG[locale]}
      suppressHydrationWarning={mayChange}
      className={fontVariables}
    >
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}

/** What every page has around it: the skip link, transitions, analytics. */
export function SiteFrame({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  return (
    <>
      <SkipLink locale={locale} />
      <RouteFocusManager />
      <PageTransition by="area">{children}</PageTransition>
      <Analytics />
      {analyticsEnabled() && <AnalyticsConsent />}
    </>
  );
}

export function SkipLink({ locale }: { locale: Locale }) {
  return (
    <a
      href="#main-content"
      className="bg-primary text-on-primary text-ui outline-focus fixed top-3 left-3 z-50 -translate-y-20 rounded-full px-4 py-2 font-medium transition-transform focus:translate-y-0 focus:outline-2 focus:outline-offset-2"
    >
      {shellTexts(locale).skip}
    </a>
  );
}
