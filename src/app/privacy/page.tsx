import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CookieSettingsButton } from "@/components/analytics-consent";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StructuredData } from "@/components/structured-data";
import { focusRing, textLink } from "@/components/ui/link-styles";
import { analyticsEnabled } from "@/lib/analytics";
import { QUESTION_URL } from "@/lib/feedback";
import {
  absoluteUrl,
  breadcrumbStructuredData,
  pageMetadata,
  pageUpdated,
  siteConfig,
} from "@/lib/site";
import { cn } from "@/lib/utils";

// Keep this page true to the code: any change to analytics, to what the
// browser stores or to what leaves the device updates it, and its date in
// siteConfig.pageUpdates.

const description =
  "PixelSynth processes your images in your browser and never uploads them. What the site counts, the cookies it asks for and what stays on your device.";

export const metadata: Metadata = pageMetadata({
  title: "Privacy",
  description,
  path: "/privacy",
});

const UPDATED = pageUpdated("/privacy");

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `Privacy | ${siteConfig.name}`,
    url: absoluteUrl("/privacy"),
    description,
    inLanguage: "en",
    dateModified: UPDATED,
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
    },
  },
  breadcrumbStructuredData([{ name: "Privacy", path: "/privacy" }]),
];

const GLANCE: [term: string, value: string][] = [
  ["Your images", "Only in this tab, on your device"],
  ["Visit counts", "Vercel, without cookies"],
  ["Analytics cookies", "Google, only if you accept"],
  ["Saved looks and palette", "This browser’s local storage"],
];

// What src/lib/track.ts sends to Google Analytics, in words: a new event
// there is a new line here.
const EDITOR_EVENTS = [
  "an image opened: from a file, a paste, a sample or the gallery, and whether it’s animated",
  "a file saved: its format (PNG, GIF, SVG, plates or text) and scale, or why saving failed",
  "an image copied, and at what scale",
  "a look applied: which built-in one, or “saved” for one of yours",
  "a share link copied",
];

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={textLink}
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function Code({ children }: { children: string }) {
  return <code className="text-fg font-mono text-sm">{children}</code>;
}

function P({ children }: { children: ReactNode }) {
  return <p className="text-body text-fg-muted">{children}</p>;
}

const SECTIONS: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "your-images",
    title: "Your images",
    body: (
      <P>
        Every image is processed in your browser, by code running on your
        device. Images, animation frames and exports are never uploaded: the
        editor has no server that receives them. Saving a file or copying an
        image happens on your device too, and closing the tab discards the image
        and its edits.
      </P>
    ),
  },
  {
    id: "visit-counts",
    title: "Visit counts",
    body: (
      <>
        <P>
          PixelSynth runs on Vercel, which counts page views with Vercel Web
          Analytics on every visit. It sets no cookies: visitors are told apart
          by a hash of each request that resets every day, so a visit can’t be
          followed from one day to the next or across sites, and the counts are
          only seen as totals.{" "}
          <ExternalLink href="https://vercel.com/docs/analytics/privacy-policy">
            How Vercel Web Analytics works
          </ExternalLink>
          .
        </P>
        <P>
          Like any host, Vercel also receives each request, with your IP address
          and browser details, to serve the pages and keep them safe.
        </P>
      </>
    ),
  },
  {
    id: "google-analytics",
    title: "Google Analytics",
    body: (
      <>
        <P>
          If you accept, the site also loads Google Analytics, and Google sets
          its <Code>_ga</Code> cookies to count visits and see which pages are
          used. Besides page views, and what Google Analytics measures on its
          own, such as clicks on links to other sites, it receives a few events
          from the editor:
        </P>
        <ul className="text-body text-fg-muted marker:text-fg-subtle list-disc space-y-1 pl-6">
          {EDITOR_EVENTS.map((event) => (
            <li key={event}>{event}</li>
          ))}
        </ul>
        <P>
          They describe what was done, never the image: no pixels, file names or
          colors, and not the names of your looks. Ad storage and ad
          personalization stay off.
        </P>
        <P>
          If you decline, Google Analytics never loads. Declining takes one
          click, the same as accepting.{" "}
          <ExternalLink href="https://policies.google.com/technologies/partner-sites">
            How Google uses this data
          </ExternalLink>
          .
        </P>
      </>
    ),
  },
  {
    id: "changing-your-choice",
    title: "Changing your choice",
    body: (
      <P>
        Use{" "}
        {analyticsEnabled() ? (
          <CookieSettingsButton className={cn(textLink, "cursor-pointer")} />
        ) : (
          "Cookie settings"
        )}
        , here or at the bottom of any page but the editor, to reopen the
        banner. Declining after accepting turns Google Analytics off and deletes
        its <Code>_ga</Code> cookies on this site. Clearing the site’s data in
        your browser also clears your choice, and the banner asks again.
      </P>
    ),
  },
  {
    id: "what-stays-in-your-browser",
    title: "What stays in your browser",
    body: (
      <P>
        Three things are kept in this browser’s local storage, on your device,
        and never sent anywhere: your cookie choice, the looks you save (their
        settings, with any characters or text you typed) and your custom
        palette. Clearing the site’s data removes them.
      </P>
    ),
  },
  {
    id: "share-links",
    title: "Share links",
    body: (
      <P>
        A share link carries your settings in its address, after{" "}
        <Code>?s=</Code>, and never your image. Settings include what you type
        into them: the characters or the text of an ASCII look. Anyone you send
        the link to can read them, and when it is opened, the address is counted
        with the visit, settings included. A look opened from the home page goes
        to the editor the same way, with the words you typed there.
      </P>
    ),
  },
  {
    id: "other-sites",
    title: "Other sites",
    body: (
      <P>
        Apart from Google Analytics when you accept it, nothing on these pages
        loads from another site: fonts, images and the editor all come from
        pixelsynth.art. Links to GitHub and other sites lead to services with
        their own privacy policies. “Report a bug”, in the editor’s help, opens
        GitHub’s form with your settings, the image’s size and your browser’s
        version filled in: never the image, its name, your own colors or what
        you typed.
      </P>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <P>
        PixelSynth is an independent project by{" "}
        <ExternalLink href={siteConfig.links.github}>
          {siteConfig.creator}
        </ExternalLink>
        . Questions about privacy?{" "}
        <ExternalLink href={QUESTION_URL}>Ask on GitHub</ExternalLink>, in the
        project’s public discussions. When this page changes, so does the date
        at the top.
      </P>
    ),
  },
];

const CONTENTS = [{ id: "at-a-glance", title: "At a glance" }, ...SECTIONS];

export default function PrivacyPage() {
  const updated = new Date(`${UPDATED}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip">
      <StructuredData data={structuredData} />
      <SiteHeader />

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
            On this page
          </p>
          <ul className="flex flex-col gap-2.5">
            {CONTENTS.map((entry) => (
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
              Your images stay on your device
            </h1>
            <p className="text-fg-muted text-sm">
              Updated <time dateTime={UPDATED}>{updated}</time>
            </p>
          </header>

          <section
            id="at-a-glance"
            aria-labelledby="at-a-glance-title"
            className="scroll-mt-24"
          >
            <h2 id="at-a-glance-title" className="sr-only">
              At a glance
            </h2>
            <dl className="border-line flex flex-col border-t">
              {GLANCE.map(([term, value]) => (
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

          {SECTIONS.map((section) => (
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
      <SiteFooter />
    </div>
  );
}
