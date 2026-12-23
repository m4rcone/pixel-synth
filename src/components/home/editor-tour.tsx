import { RichText } from "@/components/faq-list";
import { LocaleLink } from "@/components/locale-link";
import { focusRing } from "@/components/ui/link-styles";
import type { Locale } from "@/i18n/locale";
import { homeTexts, panelTexts } from "@/i18n/pages";
import { EDITOR_SHOT_WORK, EDITOR_SHOTS } from "@/lib/editor-shot";
import { cn } from "@/lib/utils";
import { pictureUrl } from "@/lib/picture-url";
import { workTitle } from "@/lib/work-guides";
import { getWork } from "@/lib/works";

/** The panel's sections, top to bottom. */
const SECTIONS = ["looks", "dither", "adjust", "color", "size"] as const;

/** The editor itself, and what its one panel holds. */
export function EditorTour({ locale }: { locale: Locale }) {
  const t = homeTexts(locale).editor;
  const names = panelTexts(locale).sections;
  const work = getWork(EDITOR_SHOT_WORK)!;
  const { desktop, phone } = EDITOR_SHOTS[locale];
  return (
    <div className="flex flex-col gap-10 lg:gap-16">
      <LocaleLink
        locale={locale}
        href={`/editor?work=${work.slug}`}
        className={cn("block rounded-xl", focusRing)}
      >
        <picture>
          <source
            media="(max-width: 47.99rem)"
            srcSet={pictureUrl(phone.src)}
            width={phone.width}
            height={phone.height}
          />
          <source
            srcSet={`${pictureUrl(desktop.src)} ${desktop.width}w, ${pictureUrl(desktop.src2x)} ${desktop.width * 2}w`}
            sizes="(min-width: 90rem) 80rem, 90vw"
          />
          {}
          <img
            src={pictureUrl(desktop.src)}
            alt={t.picture(workTitle(work, locale))}
            width={desktop.width}
            height={desktop.height}
            loading="lazy"
            decoding="async"
            className="border-line h-auto w-full rounded-xl border"
          />
        </picture>
      </LocaleLink>
      <div>
        <dl className="border-line border-b">
          {SECTIONS.map((section) => (
            <div
              key={section}
              className="border-line grid gap-x-6 gap-y-1.5 border-t py-5 lg:grid-cols-12 lg:py-6"
            >
              <dt className="font-display text-heading lg:col-span-3">
                {names[section]}
              </dt>
              <dd className="text-body text-fg-muted max-w-3xl lg:col-span-9">
                {t.sections[section]}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-body text-fg-muted mt-8 max-w-3xl">
          <span className="pointer-coarse:hidden">{t.hold} </span>
          <RichText locale={locale} parts={t.more} />
        </p>
      </div>
    </div>
  );
}
