import type { Metadata } from "next";
import { StructuredData } from "@/components/structured-data";
import { LANG, type Locale } from "@/i18n/locale";
import { homeTexts, shellTexts } from "@/i18n/pages";
import { localePath } from "@/i18n/paths";
import { EDITOR_SHOTS } from "@/lib/editor-shot";
import { breadcrumbStructuredData, pageMetadata } from "@/lib/site";
import { absoluteUrl, siteConfig } from "@/lib/site-config";

/** The editor's address, as search engines and other sites read it. */
export function editorMetadata(locale: Locale): Metadata {
  const { title, description } = shellTexts(locale).editorPage;
  return pageMetadata({ locale, title, description, path: "/editor" });
}

export function EditorStructuredData({ locale }: { locale: Locale }) {
  const { editorPage, footer } = shellTexts(locale);
  return (
    <StructuredData
      data={[
        {
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: editorPage.name,
          url: absoluteUrl(localePath(locale, "/editor")),
          description: editorPage.description,
          ...(locale !== "en" && { inLanguage: LANG[locale] }),
          applicationCategory: "MultimediaApplication",
          browserRequirements: homeTexts(locale).browser,
          operatingSystem: "Web",
          isAccessibleForFree: true,
          image: absoluteUrl(EDITOR_SHOTS[locale].desktop.src2x),
          creator: {
            "@type": "Person",
            name: siteConfig.creator,
            url: siteConfig.links.github,
          },
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          },
        },
        breadcrumbStructuredData(locale, [
          { name: footer.editor, path: "/editor" },
        ]),
      ]}
    />
  );
}
