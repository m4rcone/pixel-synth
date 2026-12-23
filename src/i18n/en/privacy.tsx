import type { ReactNode } from "react";
import {
  Code,
  CookieSettings,
  ExternalLink,
  List,
  P,
} from "@/components/privacy/prose";
import { QUESTION_URL } from "@/lib/feedback";
import { siteConfig } from "@/lib/site-config";

// Keep this page true to the code, in every language: any change to
// analytics, to what the browser stores or to what leaves the device updates
// it, and its date in siteConfig.pageUpdates.

export type PrivacySection = {
  /** Its anchor, a public one. */
  id: string;
  title: string;
  body: ReactNode;
};

/** The sections, in the order the page has them. */
export const PRIVACY_SECTIONS = [
  "images",
  "visits",
  "analytics",
  "choice",
  "storage",
  "sharing",
  "others",
  "contact",
] as const;

export const PRIVACY = {
  title: "Privacy",
  description:
    "PixelSynth processes your images in your browser and never uploads them. What the site counts, the cookies it asks for and what stays on your device.",
  heading: "Your images stay on your device",
  /** Before the date. */
  updated: "Updated",
  contents: "On this page",
  glance: { id: "at-a-glance", title: "At a glance" },
  glanceRows: [
    ["Your images", "Only in this tab, on your device"],
    ["Visit counts", "Vercel, without cookies"],
    ["Analytics cookies", "Google, only if you accept"],
    ["Saved looks and palette", "This browser’s local storage"],
  ] as [term: string, value: string][],
  card: {
    title: "Your images stay on your device",
    text: "What PixelSynth counts, what your browser keeps, and what never leaves it.",
    alt: "A covered car under a street lamp, dithered in 1-bit",
  },
  sections: {
    images: {
      id: "your-images",
      title: "Your images",
      body: (
        <P>
          Every image is processed in your browser, by code running on your
          device. Images, animation frames and exports are never uploaded: the
          editor has no server that receives them. Saving a file or copying an
          image happens on your device too, and closing the tab discards the
          image and its edits.
        </P>
      ),
    },
    visits: {
      id: "visit-counts",
      title: "Visit counts",
      body: (
        <>
          <P>
            PixelSynth runs on Vercel, which counts page views with Vercel Web
            Analytics on every visit. It sets no cookies: visitors are told
            apart by a hash of each request that resets every day, so a visit
            can’t be followed from one day to the next or across sites, and the
            counts are only seen as totals.{" "}
            <ExternalLink
              locale="en"
              href="https://vercel.com/docs/analytics/privacy-policy"
            >
              How Vercel Web Analytics works
            </ExternalLink>
            .
          </P>
          <P>
            Like any host, Vercel also receives each request, with your IP
            address and browser details, to serve the pages and keep them safe.
          </P>
        </>
      ),
    },
    analytics: {
      id: "google-analytics",
      title: "Google Analytics",
      body: (
        <>
          <P>
            If you accept, the site also loads Google Analytics, and Google sets
            its <Code>_ga</Code> cookies to count visits and see which pages are
            used. Besides page views, and what Google Analytics measures on its
            own, such as clicks on links to other sites, it receives a few
            events from the editor:
          </P>
          {/* What src/lib/track.ts sends to Google Analytics, in words: a new
              event there is a new line here. */}
          <List
            items={[
              "an image opened: from a file, a paste, a sample or the gallery, and whether it’s animated",
              "a file saved: its format (PNG, GIF, SVG, plates or text) and scale, or why saving failed",
              "an image copied, and at what scale",
              "a look applied: which built-in one, or “saved” for one of yours",
              "a share link copied",
            ]}
          />
          <P>
            They describe what was done, never the image: no pixels, file names
            or colors, and not the names of your looks. Ad storage and ad
            personalization stay off.
          </P>
          <P>
            If you decline, Google Analytics never loads. Declining takes one
            click, the same as accepting.{" "}
            <ExternalLink
              locale="en"
              href="https://policies.google.com/technologies/partner-sites"
            >
              How Google uses this data
            </ExternalLink>
            .
          </P>
        </>
      ),
    },
    choice: {
      id: "changing-your-choice",
      title: "Changing your choice",
      body: (
        <P>
          Use <CookieSettings locale="en" />, here or at the bottom of any page
          but the editor, to reopen the banner. Declining after accepting turns
          Google Analytics off and deletes its <Code>_ga</Code> cookies on this
          site. Clearing the site’s data in your browser also clears your
          choice, and the banner asks again.
        </P>
      ),
    },
    storage: {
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
    sharing: {
      id: "share-links",
      title: "Share links",
      body: (
        <P>
          A share link carries your settings in its address, after{" "}
          <Code>?s=</Code>, and never your image. Settings include what you type
          into them: the characters or the text of an ASCII look. Anyone you
          send the link to can read them, and when it is opened, the address is
          counted with the visit, settings included. A look opened from the home
          page goes to the editor the same way, with the words you typed there.
        </P>
      ),
    },
    others: {
      id: "other-sites",
      title: "Other sites",
      body: (
        <P>
          Apart from Google Analytics when you accept it, nothing on these pages
          loads from another site: fonts, images and the editor all come from
          pixelsynth.art. Links to GitHub and other sites lead to services with
          their own privacy policies. “Report a bug”, in the editor’s help,
          opens GitHub’s form with your settings, the image’s size and your
          browser’s version filled in: never the image, its name, your own
          colors or what you typed.
        </P>
      ),
    },
    contact: {
      id: "contact",
      title: "Contact",
      body: (
        <P>
          PixelSynth is an independent project by{" "}
          <ExternalLink locale="en" href={siteConfig.links.github}>
            {siteConfig.creator}
          </ExternalLink>
          . Questions about privacy?{" "}
          <ExternalLink locale="en" href={QUESTION_URL}>
            Ask on GitHub
          </ExternalLink>
          , in the project’s public discussions. When this page changes, so does
          the date at the top.
        </P>
      ),
    },
  } satisfies Record<
    (typeof PRIVACY_SECTIONS)[number],
    PrivacySection
  > as Record<(typeof PRIVACY_SECTIONS)[number], PrivacySection>,
};

export type PrivacyTexts = typeof PRIVACY;
