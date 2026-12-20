import Link from "next/link";
import { CookieSettingsButton } from "@/components/analytics-consent";
import { DitherBand } from "@/components/dither-band";
import { Button } from "@/components/ui/button";
import { focusRing } from "@/components/ui/link-styles";
import { ALGORITHMS } from "@/lib/algorithms";
import { analyticsEnabled } from "@/lib/analytics";
import { PIXEL_ART_LINK } from "@/lib/editor/pixel-art";
import { BUG_REPORT_URL, FEATURE_IDEA_URL } from "@/lib/feedback";
import { paletteHref } from "@/lib/palette-guides";
import { PALETTE_PRESETS } from "@/lib/palettes";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

type FooterLink = {
  label: string;
  href: string;
  external?: boolean;
  /** An index page: drawn with an arrow. */
  index?: boolean;
};

const COLUMNS: {
  title: string;
  links: FooterLink[];
  wide?: boolean;
  /** Only the compact map (below xl) or only the full one. */
  only?: "compact" | "full";
}[] = [
  {
    title: "Editor",
    links: [
      { label: "Open the editor", href: "/editor" },
      { label: "Try the sample", href: "/editor?sample=1" },
      { label: "Try an animated GIF", href: "/editor?sample=animated" },
      { label: "Pixel art preset", href: PIXEL_ART_LINK },
    ],
  },
  // Below xl the library is two links; from xl, every algorithm and palette
  // (in the page either way, so each page links to all of them).
  {
    title: "Library",
    only: "compact",
    links: [
      {
        label: `${ALGORITHMS.length} algorithms`,
        href: "/algorithms",
        index: true,
      },
      {
        label: `${PALETTE_PRESETS.length} palettes`,
        href: "/palettes",
        index: true,
      },
    ],
  },
  {
    title: `${ALGORITHMS.length} algorithms`,
    wide: true,
    only: "full",
    links: ALGORITHMS.map((algorithm) => ({
      label: algorithm.shortName,
      href: `/algorithms/${algorithm.slug}`,
    })),
  },
  {
    title: `${PALETTE_PRESETS.length} palettes`,
    wide: true,
    only: "full",
    links: PALETTE_PRESETS.map((palette) => ({
      label: palette.name,
      href: paletteHref(palette.id),
    })),
  },
  {
    title: "About",
    links: [
      {
        label: "Source on GitHub",
        href: siteConfig.links.repository,
        external: true,
      },
      { label: "Suggest a feature", href: FEATURE_IDEA_URL, external: true },
      { label: "Report a bug", href: BUG_REPORT_URL, external: true },
      {
        label: "Support on Ko-fi",
        href: siteConfig.links.support,
        external: true,
      },
      { label: "Privacy", href: "/privacy" },
    ],
  },
];

const linkClass = cn(
  "text-fg-muted hover:text-fg rounded-sm text-sm leading-6 transition-colors",
  focusRing,
);

function FooterAnchor({ link }: { link: FooterLink }) {
  if (!link.external) {
    return (
      <Link href={link.href} className={linkClass}>
        {link.label}
        {link.index && <span aria-hidden="true"> →</span>}
      </Link>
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
      <span aria-hidden="true"> ↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/**
 * The end of every page but the editor's. A dithered seam into a light slab
 * with the one call to action, another seam down into the mat, then the site
 * map (from xl every algorithm and palette, below it their two indexes) and
 * the wordmark across the whole column.
 */
export function SiteFooter({
  from = "bg-paper",
  className,
}: {
  /** The material the page ends on: the paper, or the mat ("bg-mat"). */
  from?: "bg-paper" | "bg-mat";
  className?: string;
}) {
  return (
    <footer className={cn("flex flex-col", className)}>
      <DitherBand from={from} to="bg-ink" />
      <section
        aria-labelledby="footer-cta"
        className="inverse px-page flex flex-col gap-8 py-14 lg:flex-row lg:items-end lg:justify-between lg:py-18"
      >
        <div className="flex flex-col gap-5">
          <h2 id="footer-cta" className="font-display text-display">
            Load. Tune.
            <br />
            Export.
          </h2>
          <p className="text-fg-muted text-base">
            Free, no account, no watermark. Your image never leaves this tab.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild size="lg">
            <Link href="/editor">Dither your image</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/editor?sample=1">Try the sample</Link>
          </Button>
        </div>
      </section>
      <DitherBand from="bg-ink" to="bg-mat" />

      <div className="bg-mat px-page flex flex-col gap-14 pt-10 pb-7 lg:gap-16">
        <nav
          aria-label="Site map"
          className="border-line border-t pt-9 lg:pt-12"
        >
          <ul className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-3 md:gap-x-10 xl:grid-cols-6">
            {COLUMNS.map((column) => (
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
                <p className="text-label text-fg">{column.title}</p>
                <ul
                  className={cn(
                    "flex flex-col gap-1",
                    column.wide && "grid grid-cols-2 gap-x-6",
                  )}
                >
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <FooterAnchor link={link} />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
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
          <div className="border-line text-readout text-fg-muted flex flex-col gap-3 border-t pt-5 md:flex-row md:items-center md:justify-between">
            <p>
              © 2026 PixelSynth · Free, no ads, runs in your browser
              {analyticsEnabled() && (
                <>
                  {" · "}
                  <CookieSettingsButton
                    className={cn(
                      "hover:text-fg cursor-pointer rounded-sm transition-colors",
                      focusRing,
                    )}
                  />
                </>
              )}
            </p>
            <a
              href={siteConfig.links.support}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "text-fg hover:text-fg-strong rounded-sm transition-colors",
                focusRing,
              )}
            >
              Buy me a coffee →
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
