import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StructuredData } from "@/components/structured-data";
import { focusRing } from "@/components/ui/link-styles";
import { PRIVACY_SECTIONS } from "@/i18n/en/privacy";
import { LANG, type Locale } from "@/i18n/locale";
import { privacyTexts } from "@/i18n/pages";
import { localePath } from "@/i18n/paths";
import {
  breadcrumbStructuredData,
  pageMetadata,
  websiteData,
} from "@/lib/site";
import { absoluteUrl, pageUpdated, siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const PATH = "/privacy";
const UPDATED = pageUpdated(PATH);

export function privacyMetadata(locale: Locale): Metadata {
  const { title, description } = privacyTexts(locale);
  return pageMetadata({ locale, title, description, path: PATH });
}

function structuredData(locale: Locale) {
  const { title, description } = privacyTexts(locale);
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: `${title} | ${siteConfig.name}`,
      url: absoluteUrl(localePath(locale, PATH)),
      description,
      inLanguage: LANG[locale],
      dateModified: UPDATED,
      isPartOf: websiteData(locale),
    },
    breadcrumbStructuredData(locale, [{ name: title, path: PATH }]),
  ];
}

export function PrivacyPage({ locale }: { locale: Locale }) {
  const t = privacyTexts(locale);
  const sections = PRIVACY_SECTIONS.map((section) => t.sections[section]);
  const updated = new Date(`${UPDATED}T00:00:00Z`).toLocaleDateString(
    locale === "en" ? "en-US" : LANG[locale],
    { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" },
  );

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip">
      <StructuredData data={structuredData(locale)} />
      <SiteHeader locale={locale} />

      <main
        id="main-content"
        tabIndex={-1}
        className="px-page flex-1 pt-12 pb-18 focus:outline-hidden lg:grid lg:grid-cols-12 lg:gap-x-6 lg:pt-20 lg:pb-0"
      >
        <nav
          aria-labelledby="contents-title"
          className="flex flex-col gap-4 max-lg:hidden lg:sticky lg:top-24 lg:col-span-3 lg:self-start"
        >
          <p id="contents-title" className="text-section text-fg">
            {t.contents}
          </p>
          <ul className="flex flex-col gap-2.5">
            {[t.glance, ...sections].map((entry) => (
              <li key={entry.id}>
                <a
                  href={`#${entry.id}`}
                  className={cn(
                    "text-label text-fg-muted hover:text-fg rounded-sm transition-colors",
                    focusRing,
                  )}
                >
                  {entry.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <article className="flex max-w-180 flex-col gap-9 lg:col-span-8 lg:col-start-5 lg:gap-14 lg:pb-36">
          <header className="flex flex-col gap-4 lg:gap-6">
            <h1
              tabIndex={-1}
              className="font-display text-display text-balance focus:outline-hidden"
            >
              {t.heading}
            </h1>
            <p className="text-fg-muted text-sm">
              {t.updated} <time dateTime={UPDATED}>{updated}</time>
            </p>
          </header>

          <section
            id={t.glance.id}
            aria-labelledby={`${t.glance.id}-title`}
            className="scroll-mt-24"
          >
            <h2 id={`${t.glance.id}-title`} className="sr-only">
              {t.glance.title}
            </h2>
            <dl className="border-line flex flex-col border-t">
              {t.glanceRows.map(([term, value]) => (
                <div
                  key={term}
                  className="border-line flex flex-col gap-1 border-b py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                >
                  <dt className="text-label text-fg">{term}</dt>
                  <dd className="text-fg-muted text-sm sm:text-right">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className="flex scroll-mt-24 flex-col gap-3.5"
            >
              <h2
                id={`${section.id}-title`}
                className="font-display text-heading"
              >
                {section.title}
              </h2>
              {section.body}
            </section>
          ))}
        </article>
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
