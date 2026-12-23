import { LocaleLink } from "@/components/locale-link";
import { focusRing, textLink } from "@/components/ui/link-styles";
import type { Locale } from "@/i18n/locale";
import { shellTexts } from "@/i18n/pages";
import type { FaqEntry, FaqPart } from "@/lib/faq";

/** Collapsible questions; build the FAQPage data from the same entries. */
export function FaqList({
  locale,
  faq,
  className = "max-w-3xl",
}: {
  locale: Locale;
  faq: FaqEntry[];
  className?: string;
}) {
  return (
    <div className={`border-line border-b ${className}`}>
      {faq.map((entry) => (
        <details key={entry.question} className="group border-line border-t">
          <summary
            className={`flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-medium ${focusRing}`}
          >
            {entry.question}
            {/* A plus that loses its upright when open. */}
            <span aria-hidden="true" className="relative size-3.5 shrink-0">
              <span className="bg-fg absolute inset-x-0 top-1/2 h-px -translate-y-1/2" />
              <span className="bg-fg absolute inset-y-0 left-1/2 w-px -translate-x-1/2 group-open:hidden" />
            </span>
          </summary>
          <p className="text-fg-muted mb-6 max-w-2xl pr-10 leading-relaxed">
            <RichText locale={locale} parts={entry.answer} />
          </p>
        </details>
      ))}
    </div>
  );
}

/**
 * Text with inline links, to the site's pages by their English addresses;
 * absolute URLs open in a new tab.
 */
export function RichText({
  locale,
  parts,
}: {
  locale: Locale;
  parts: FaqPart[];
}) {
  return parts.map((part, index) =>
    typeof part === "string" ? (
      part
    ) : /^https?:/.test(part.href) ? (
      <a
        key={index}
        href={part.href}
        target="_blank"
        rel="noopener noreferrer"
        className={textLink}
      >
        {part.text}
        <span className="sr-only"> {shellTexts(locale).newTab}</span>
      </a>
    ) : (
      <LocaleLink
        key={index}
        locale={locale}
        href={part.href}
        className={textLink}
      >
        {part.text}
      </LocaleLink>
    ),
  );
}
