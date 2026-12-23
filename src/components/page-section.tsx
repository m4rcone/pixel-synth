import type { ReactNode } from "react";
import { FaqList } from "@/components/faq-list";
import type { Locale } from "@/i18n/locale";
import { shellTexts } from "@/i18n/pages";
import type { FaqEntry } from "@/lib/faq";
import { cn } from "@/lib/utils";

/** A section of a page, with its heading beside what it holds from lg. */
export function PageSection({
  id,
  title,
  className,
  children,
}: {
  /** The heading's id. */
  id: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "px-page grid gap-x-6 gap-y-8 pt-24 lg:grid-cols-12 lg:pt-36",
        className,
      )}
    >
      <h2
        id={id}
        className="font-display text-title text-balance lg:col-span-4"
      >
        {title}
      </h2>
      <div className="lg:col-span-8">{children}</div>
    </section>
  );
}

export function Questions({
  locale,
  faq,
  className,
}: {
  locale: Locale;
  faq: FaqEntry[];
  className?: string;
}) {
  return (
    <PageSection
      id="questions-title"
      title={shellTexts(locale).questions}
      className={className}
    >
      <FaqList locale={locale} faq={faq} className="max-w-none" />
    </PageSection>
  );
}
