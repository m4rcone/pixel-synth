import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { textLink } from "@/components/ui/link-styles";
import { effectHref } from "@/lib/effects";
import { NOT_FOUND, NOT_FOUND_TEXT } from "@/lib/not-found";
import { cn } from "@/lib/utils";

/**
 * Writes the missing address under the title (`requested-path` shows its
 * data-path). An inline script, not a client component: the root 404 travels
 * in every page's payload, and its client code would load on every page. It
 * runs when the 404 itself loads; after an in-app link, the address stays
 * hidden.
 */
const SHOW_PATH = `(function(){var p=location.pathname;try{p=decodeURIComponent(p)}catch(e){}document.getElementById("requested-path").setAttribute("data-path",p)})()`;

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
  // Not the home's, which the layout gives every page without its own.
  alternates: {},
};

export default function NotFound() {
  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip">
      <SiteHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 focus:outline-hidden"
      >
        {/* Backgrounds, not <img>s: an image here would be preloaded on every
            page. The narrow cut until the wide one fits. */}
        <div aria-hidden="true" className="bg-mat @container">
          {NOT_FOUND.map(({ id, src, width }) => (
            <div
              key={id}
              className={cn(
                "crisp-cover-bg h-60 md:h-100 xl:h-120",
                id === "wide" ? "max-xl:hidden" : "xl:hidden",
              )}
              style={
                {
                  backgroundImage: `url(${src})`,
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
              This page doesn’t exist
            </h1>
            <p
              id="requested-path"
              suppressHydrationWarning
              className="requested-path text-readout text-fg mt-6 truncate"
            />
            <script dangerouslySetInnerHTML={{ __html: SHOW_PATH }} />
            <p className="text-body text-fg-muted mt-3 max-w-xl">
              The address may be mistyped, or the page may have moved.
            </p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Button asChild size="lg">
                <Link href="/">Go to the home page</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/editor">Open the editor</Link>
              </Button>
            </div>
          </div>
          <p className="text-fg-muted max-w-sm self-end leading-relaxed lg:col-span-4 lg:col-start-9">
            The number up there is the editor’s ASCII, writing “
            {NOT_FOUND_TEXT.trim()}” over and over.{" "}
            <Link href={effectHref("ascii-art")} className={textLink}>
              Draw a picture with your own words
            </Link>
            .
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
