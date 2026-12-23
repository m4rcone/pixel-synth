import "./globals.css";
import type { Metadata } from "next";
import { NotFoundIn } from "@/components/not-found-language";
import { NotFoundPage } from "@/components/not-found-page";
import { RootDocument, SiteFrame } from "@/components/root-document";
import { SiteTextsProvider as EnglishTexts } from "@/i18n/en/site-provider";
import type { Locale } from "@/i18n/locale";
import { shellTexts } from "@/i18n/pages";
import { SiteTextsProvider as PortugueseTexts } from "@/i18n/pt-br/site-provider";
import { siteMetadata, siteViewport } from "@/lib/site";
import { siteConfig } from "@/lib/site-config";

/**
 * The page of every address that leads nowhere, in either language: Next has
 * one for the whole site, drawn once, outside both root layouts. It holds
 * the two languages' pages, and the browser shows the address's.
 */

/**
 * Under /pt-br, the language and nothing to see until the page is in it: a
 * moment, or three seconds at most if its script never comes.
 */
const WAIT = `(function(h){if(!/^\\/pt-br(\\/|$)/.test(location.pathname))return;h.lang="pt-BR";h.style.visibility="hidden";setTimeout(function(){h.style.visibility=""},3000)})(document.documentElement)`;

const title = (locale: Locale) =>
  `${shellTexts(locale).notFound.title} | ${siteConfig.name}`;

export const metadata: Metadata = {
  metadataBase: siteMetadata("en").metadataBase,
  description: shellTexts("en").description,
  robots: { index: false, follow: true },
};

export const viewport = siteViewport;

export default function GlobalNotFound() {
  return (
    <RootDocument locale="en" mayChange>
      <script dangerouslySetInnerHTML={{ __html: WAIT }} />
      <NotFoundIn
        pages={{
          en: {
            title: title("en"),
            page: (
              <EnglishTexts>
                <SiteFrame locale="en">
                  <NotFoundPage locale="en" />
                </SiteFrame>
              </EnglishTexts>
            ),
          },
          "pt-br": {
            title: title("pt-br"),
            page: (
              <PortugueseTexts>
                <SiteFrame locale="pt-br">
                  <NotFoundPage locale="pt-br" />
                </SiteFrame>
              </PortugueseTexts>
            ),
          },
        }}
      />
    </RootDocument>
  );
}
