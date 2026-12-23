import { CookieSettingsButton } from "@/components/analytics-consent";
import { DitherBand } from "@/components/dither-band";
import { LanguageLink } from "@/components/language-link";
import { InEnglish, LocaleLink } from "@/components/locale-link";
import { OpenImage } from "@/components/open-image";
import { Button } from "@/components/ui/button";
import { focusRing } from "@/components/ui/link-styles";
import type { Locale } from "@/i18n/locale";
import { panelTexts, shellTexts } from "@/i18n/pages";
import { isTranslated } from "@/i18n/paths";
import { ALGORITHMS } from "@/lib/algorithms";
import { analyticsEnabled } from "@/lib/analytics";
import { EFFECTS, effectHref, effectName } from "@/lib/effects";
import { BUG_REPORT_URL, FEATURE_IDEA_URL } from "@/lib/feedback";
import { paletteHref } from "@/lib/palette-guides";
import { PALETTE_PRESETS } from "@/lib/palettes";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

type FooterLink = { label: string; href: string; external?: boolean };

type Column = {
  title: string;
  links: FooterLink[];
  /** Two columns of links. */
  wide?: boolean;
  /** Only the compact map (below xl) or only the full one. */
  only?: "compact" | "full";
};

function columns(locale: Locale): Column[] {
  const t = shellTexts(locale).footer;
  const { algorithms, palettes } = panelTexts(locale);
  return [
    {
      title: t.editor,
      links: [
        { label: t.openEditor, href: "/editor" },
        { label: t.sampleImage, href: "/editor?sample=1" },
        { label: t.sampleGif, href: "/editor?sample=animated" },
        { label: t.gallery, href: "/gallery" },
      ],
    },
    {
      title: t.effects,
      links: EFFECTS.map(({ id }) => ({
        label: effectName(id, locale),
        href: effectHref(id),
      })),
    },
    // Below xl the library is two links; from xl, every algorithm and palette
    // (in the page either way, so each page links to all of them).
    {
      title: t.library,
      only: "compact",
      links: [
        { label: t.countAlgorithms(ALGORITHMS.length), href: "/algorithms" },
        { label: t.countPalettes(PALETTE_PRESETS.length), href: "/palettes" },
      ],
    },
    {
      title: t.algorithms,
      wide: true,
      only: "full",
      links: ALGORITHMS.map(({ slug }) => ({
        label: algorithms[slug],
        href: `/algorithms/${slug}`,
      })),
    },
    {
      title: t.palettes,
      wide: true,
      only: "full",
      links: PALETTE_PRESETS.map(({ id }) => ({
        label: palettes[id],
        href: paletteHref(id),
      })),
    },
    {
      title: t.about,
      links: [
        {
          label: t.source,
          href: siteConfig.links.repository,
          external: true,
        },
        { label: t.idea, href: FEATURE_IDEA_URL, external: true },
        { label: t.bug, href: BUG_REPORT_URL, external: true },
        { label: t.privacy, href: "/privacy" },
      ],
    },
  ];
}

const linkClass = cn(
  "text-fg-muted hover:text-fg rounded-sm text-sm leading-6 transition-colors",
  focusRing,
);

function FooterAnchor({
  locale,
  link,
  note,
}: {
  locale: Locale;
  link: FooterLink;
  note?: "none";
}) {
  if (!link.external) {
    return (
      <LocaleLink
        locale={locale}
        href={link.href}
        note={note}
        className={linkClass}
      >
        {link.label}
      </LocaleLink>
    );
  }
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      className={linkClass}
    >
      {link.label}
      <span className="sr-only"> {shellTexts(locale).newTab}</span>
    </a>
  );
}

/**
 * The end of every page but the editor's. A dithered seam into a light slab
 * with the way to open an image, another seam down into the mat, then the
 * site map (from xl every algorithm and palette, below it their two indexes)
 * and the wordmark across the whole column.
 */
export function SiteFooter({ locale }: { locale: Locale }) {
  const t = shellTexts(locale).footer;
  return (
    <footer className="flex flex-col">
      <DitherBand from="bg-paper" to="bg-ink" />
      <section
        aria-labelledby="footer-cta"
        className="inverse px-page flex flex-col gap-8 py-14 lg:py-18"
      >
        <h2 id="footer-cta" className="font-display text-display text-balance">
          {t.title}
        </h2>
        <div className="flex flex-col gap-x-8 gap-y-6 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-2.5">
            <OpenImage />
            <Button asChild size="lg" variant="outline">
              <LocaleLink locale={locale} href="/editor">
                {t.openEditor}
              </LocaleLink>
            </Button>
          </div>
          <p className="text-fg-muted">{t.promise}</p>
        </div>
      </section>
      <DitherBand from="bg-ink" to="bg-mat" />

      <div className="bg-mat px-page flex flex-col gap-14 pt-14 pb-7 lg:gap-16 lg:pt-18">
        <nav aria-label={t.map}>
          <ul className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-4 xl:grid-cols-7">
            {columns(locale).map((column) => {
              // Its title says so, and not each of its links.
              const inEnglish = column.links.every(
                ({ href }) => !isTranslated(locale, href),
              );
              return (
                <li
                  key={column.title}
                  className={cn(
                    "flex flex-col gap-4",
                    column.wide && "col-span-2",
                    column.only === "compact" && "xl:hidden",
                    column.only === "full" && "max-xl:hidden",
                  )}
                >
                  {/* A column title, not a heading: the site map stays out of
                    each page's outline. */}
                  <p className="text-label text-fg">
                    {column.title}
                    {inEnglish && (
                      <InEnglish
                        locale={locale}
                        className="text-fg-muted font-normal"
                      />
                    )}
                  </p>
                  <ul
                    className={cn(
                      "flex flex-col gap-1",
                      column.wide && "grid grid-cols-2 gap-x-6",
                    )}
                  >
                    {column.links.map((link) => (
                      <li key={link.label}>
                        <FooterAnchor
                          locale={locale}
                          link={link}
                          note={inEnglish ? "none" : undefined}
                        />
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex flex-col gap-6">
          <div className="@container">
            <p
              aria-hidden="true"
              className="text-wordmark-fill text-fg select-none"
            >
              PixelSynth
            </p>
          </div>
          <div className="text-hint text-fg-muted flex flex-wrap gap-x-6 gap-y-2">
            <p>© 2026 PixelSynth</p>
            <LanguageLink
              locale={locale}
              className={cn(
                "hover:text-fg rounded-sm transition-colors",
                focusRing,
              )}
            />
            {analyticsEnabled() && (
              <CookieSettingsButton
                className={cn(
                  "hover:text-fg cursor-pointer rounded-sm transition-colors",
                  focusRing,
                )}
              />
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
