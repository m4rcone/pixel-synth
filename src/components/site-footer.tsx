import Link from "next/link";
import { CookieSettingsButton } from "@/components/analytics-consent";
import { DitherBand } from "@/components/dither-band";
import { OpenImage } from "@/components/open-image";
import { Button } from "@/components/ui/button";
import { focusRing } from "@/components/ui/link-styles";
import { ALGORITHMS } from "@/lib/algorithms";
import { analyticsEnabled } from "@/lib/analytics";
import { EFFECTS, effectHref } from "@/lib/effects";
import { BUG_REPORT_URL, FEATURE_IDEA_URL } from "@/lib/feedback";
import { paletteHref } from "@/lib/palette-guides";
import { PALETTE_PRESETS } from "@/lib/palettes";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

type FooterLink = { label: string; href: string; external?: boolean };

const COLUMNS: {
  title: string;
  links: FooterLink[];
  /** Two columns of links. */
  wide?: boolean;
  /** Only the compact map (below xl) or only the full one. */
  only?: "compact" | "full";
}[] = [
  {
    title: "Editor",
    links: [
      { label: "Open the editor", href: "/editor" },
      { label: "Try a sample image", href: "/editor?sample=1" },
      { label: "Try a sample GIF", href: "/editor?sample=animated" },
      { label: "Gallery", href: "/gallery" },
    ],
  },
  {
    title: "Effects",
    links: EFFECTS.map(({ id, name }) => ({
      label: name,
      href: effectHref(id),
    })),
  },
  // Below xl the library is two links; from xl, every algorithm and palette
  // (in the page either way, so each page links to all of them).
  {
    title: "Library",
    only: "compact",
    links: [
      { label: `${ALGORITHMS.length} algorithms`, href: "/algorithms" },
      { label: `${PALETTE_PRESETS.length} palettes`, href: "/palettes" },
    ],
  },
  {
    title: "Algorithms",
    wide: true,
    only: "full",
    links: ALGORITHMS.map((algorithm) => ({
      label: algorithm.shortName,
      href: `/algorithms/${algorithm.slug}`,
    })),
  },
  {
    title: "Palettes",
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
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/**
 * The end of every page but the editor's. A dithered seam into a light slab
 * with the way to open an image, another seam down into the mat, then the
 * site map (from xl every algorithm and palette, below it their two indexes)
 * and the wordmark across the whole column.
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
        className="inverse px-page flex flex-col gap-8 py-14 lg:py-18"
      >
        <h2 id="footer-cta" className="font-display text-display text-balance">
          Now try your own image
        </h2>
        <div className="flex flex-col gap-x-8 gap-y-6 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-2.5">
            <OpenImage />
            <Button asChild size="lg" variant="outline">
              <Link href="/editor">Open the editor</Link>
            </Button>
          </div>
          <p className="text-fg-muted">
            Free, with no account and no watermark. The image never leaves your
            device.
          </p>
        </div>
      </section>
      <DitherBand from="bg-ink" to="bg-mat" />

      <div className="bg-mat px-page flex flex-col gap-14 pt-14 pb-7 lg:gap-16 lg:pt-18">
        <nav aria-label="Site map">
          <ul className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-4 xl:grid-cols-7">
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
          <div className="text-hint text-fg-muted flex flex-wrap gap-x-6 gap-y-2">
            <p>© 2026 PixelSynth</p>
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
