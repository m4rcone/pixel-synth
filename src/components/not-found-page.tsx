import type { CSSProperties } from "react";
import { LocaleLink } from "@/components/locale-link";
import { RequestedPath } from "@/components/not-found-language";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { textLink } from "@/components/ui/link-styles";
import type { Locale } from "@/i18n/locale";
import { shellTexts } from "@/i18n/pages";
import { effectHref } from "@/lib/effects";
import { NOT_FOUND, NOT_FOUND_TEXT, notFoundPicture } from "@/lib/not-found";
import { cn } from "@/lib/utils";

/** What an address that leads nowhere shows, in a language. */
export function NotFoundPage({ locale }: { locale: Locale }) {
  const t = shellTexts(locale).notFound;
  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip">
      <SiteHeader locale={locale} />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 focus:outline-hidden"
      >
        {/* Backgrounds, not <img>s: only the cut that shows is downloaded.
            The narrow one until the wide one fits. */}
        <div aria-hidden="true" className="bg-mat @container">
          {NOT_FOUND.map(({ id, width }) => (
            <div
              key={id}
              className={cn(
                "crisp-cover-bg h-60 md:h-100 xl:h-120",
                id === "wide" ? "max-xl:hidden" : "xl:hidden",
              )}
              style={
                {
                  backgroundImage: `url(${notFoundPicture(id, locale)})`,
                  "--crisp-width": `${width}px`,
                  "--crisp-max": `${width * 4}px`,
                } as CSSProperties
              }
            />
          ))}
        </div>

        <div className="px-page grid gap-x-6 gap-y-10 pt-10 pb-20 lg:grid-cols-12 lg:pt-14 lg:pb-28">
          <div className="lg:col-span-6">
            <h1
              tabIndex={-1}
              className="font-display text-display text-balance focus:outline-hidden"
            >
              {t.heading}
            </h1>
            <RequestedPath className="text-readout text-fg mt-6 truncate" />
            <p className="text-body text-fg-muted mt-3 max-w-xl">{t.text}</p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Button asChild size="lg">
                <LocaleLink locale={locale} href="/">
                  {t.home}
                </LocaleLink>
              </Button>
              <Button asChild size="lg" variant="outline">
                <LocaleLink locale={locale} href="/editor">
                  {t.editor}
                </LocaleLink>
              </Button>
            </div>
          </div>
          <p className="text-fg-muted max-w-sm self-end leading-relaxed lg:col-span-4 lg:col-start-9">
            {t.picture(NOT_FOUND_TEXT[locale].trim())}{" "}
            <LocaleLink
              locale={locale}
              href={effectHref("ascii-art")}
              className={textLink}
            >
              {t.ascii}
            </LocaleLink>
            .
          </p>
        </div>
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
