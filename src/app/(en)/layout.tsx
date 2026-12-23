import "../globals.css";
import type { ReactNode } from "react";
import { RootDocument, SiteFrame } from "@/components/root-document";
import { SiteTextsProvider } from "@/i18n/en/site-provider";
import { siteMetadata, siteViewport } from "@/lib/site";

export const metadata = siteMetadata("en");
export const viewport = siteViewport;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <RootDocument locale="en">
      <SiteTextsProvider>
        <SiteFrame locale="en">{children}</SiteFrame>
      </SiteTextsProvider>
    </RootDocument>
  );
}
