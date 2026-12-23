import "../globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RootDocument, SiteFrame } from "@/components/root-document";
import { SiteTextsProvider } from "@/i18n/pt-br/site-provider";
import { siteMetadata, siteViewport } from "@/lib/site";

export const metadata: Metadata = {
  ...siteMetadata("pt-br"),
  // Its own (manifest.webmanifest/route.ts); app/manifest.ts is English.
  manifest: "/pt-br/manifest.webmanifest",
};
export const viewport = siteViewport;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <RootDocument locale="pt-br">
      <SiteTextsProvider>
        <SiteFrame locale="pt-br">{children}</SiteFrame>
      </SiteTextsProvider>
    </RootDocument>
  );
}
