import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { textLink } from "@/components/ui/link-styles";
import { ALGORITHMS } from "@/lib/algorithms";
import { PALETTE_PRESETS } from "@/lib/palettes";
import { NO_SIGNAL } from "@/lib/samples";

/**
 * Writes the missing address into the screen's label (`requested-path` shows
 * its data-path). An inline script, not a client component: the root 404
 * travels in every page's payload, and its client code would load on every
 * page. It runs when the 404 itself loads; after an in-app link, the label
 * stays hidden.
 */
const SHOW_PATH = `(function(){var p=location.pathname;try{p=decodeURIComponent(p)}catch(e){}document.getElementById("requested-path").setAttribute("data-path",p)})()`;

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip">
      <SiteHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="px-page flex flex-1 flex-col gap-6 pt-6 pb-18 focus:outline-hidden lg:flex-row lg:items-center lg:justify-between lg:gap-16 lg:pt-30 lg:pb-34"
      >
        <div className="flex flex-col gap-6 lg:basis-135 lg:gap-7">
          <h1
            tabIndex={-1}
            className="flex flex-col gap-4 focus:outline-hidden lg:gap-7"
          >
            <span className="text-eyebrow">Error 404</span>{" "}
            <span className="font-display text-display">No signal.</span>
          </h1>
          <p className="text-body text-fg-muted">
            There’s nothing at this address. The link may be off by a pixel, or
            the page may have moved.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-2.5">
            <Button asChild size="lg">
              <Link href="/editor">Open the editor</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/">Go to the home page</Link>
            </Button>
          </div>
          <p className="text-readout text-fg-muted">
            Or browse the{" "}
            <Link href="/algorithms" className={textLink}>
              {ALGORITHMS.length} algorithms
            </Link>{" "}
            and the{" "}
            <Link href="/palettes" className={textLink}>
              {PALETTE_PRESETS.length} palettes
            </Link>
            .
          </p>
        </div>

        {/* A dead channel: the engine's Random dither over a gray field,
            enlarged in whole pixels. Above the text on phones. */}
        <div
          aria-hidden="true"
          className="bg-well @container relative aspect-16/10 w-full min-w-0 overflow-hidden max-lg:order-first lg:basis-160"
        >
          {/* A background, not an <img>: an image here would be preloaded
              on every page. */}
          <div
            className="crisp-cover-bg absolute inset-0"
            style={
              {
                backgroundImage: `url(${NO_SIGNAL.src})`,
                "--crisp-width": `${NO_SIGNAL.width}px`,
                // 4× beside the text, up to 6× across a tablet.
                "--crisp-max": `${NO_SIGNAL.width * 6}px`,
              } as CSSProperties
            }
          />
          <span className="bg-fg text-surface absolute top-4 left-4 h-7 px-2.5 font-mono text-sm leading-7">
            CH 404
          </span>
          <div className="absolute inset-x-4 bottom-4 flex">
            <span
              id="requested-path"
              suppressHydrationWarning
              className="requested-path bg-surface text-fg text-readout truncate px-2 leading-6"
            />
          </div>
          <script dangerouslySetInnerHTML={{ __html: SHOW_PATH }} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
