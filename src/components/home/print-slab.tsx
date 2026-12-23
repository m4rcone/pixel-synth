import { CrispPicture } from "@/components/crisp-picture";
import { DitherBand } from "@/components/dither-band";
import { RichText } from "@/components/faq-list";
import { LocaleLink } from "@/components/locale-link";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/locale";
import { homeTexts } from "@/i18n/pages";
import {
  figureHref,
  figureWork,
  PRINT,
  PRINT_DOTS,
  printFiles,
  printPlate,
} from "@/lib/figures";
import { pictureUrl } from "@/lib/picture-url";
import { workTitle } from "@/lib/work-guides";

const { width, height } = PRINT;

/**
 * The home on paper: a print, the plates it separates into under the names
 * the export gives them, its dots as outlines, and the sizes files carry.
 */
export function PrintSlab({ locale }: { locale: Locale }) {
  const t = homeTexts(locale).print;
  const files = printFiles();
  const work = figureWork(PRINT);
  return (
    <>
      <DitherBand from="bg-paper" to="bg-ink" />
      <section
        aria-labelledby="print-title"
        className="inverse px-page grid gap-x-6 gap-y-12 py-16 lg:grid-cols-12 lg:gap-y-16 lg:py-24"
      >
        <CrispPicture
          src={PRINT.src}
          width={width}
          height={height}
          alt={t.picture(workTitle(work, locale))}
          className="aspect-square bg-transparent lg:col-span-6"
        />
        <div className="flex flex-col gap-6 lg:col-span-5 lg:col-start-8 lg:self-end">
          <h2 id="print-title" className="font-display text-title text-balance">
            {t.title}
          </h2>
          <p className="text-body text-fg-muted">{t.plates}</p>
          <p className="text-body text-fg-muted">{t.modes}</p>
          <Button asChild variant="outline" size="lg" className="self-start">
            <LocaleLink locale={locale} href={figureHref(PRINT)}>
              {t.open}
            </LocaleLink>
          </Button>
        </div>

        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 lg:col-span-12 lg:grid-cols-4 lg:gap-x-6">
          {files.plates.map(({ id, file }) => (
            <li key={id} className="flex min-w-0 flex-col gap-3">
              <CrispPicture
                src={printPlate(id)}
                width={width}
                height={height}
                alt={t.plate[id]}
                className="aspect-square bg-transparent"
              />
              <p className="text-hint text-fg-muted wrap-anywhere">{file}</p>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-5 lg:col-span-6">
          <div className="grid grid-cols-2 gap-4 lg:gap-6">
            <CrispPicture
              src={PRINT_DOTS.src}
              width={PRINT_DOTS.width}
              height={PRINT_DOTS.height}
              alt={t.dotsPng}
              className="aspect-square bg-transparent"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pictureUrl(PRINT_DOTS.svg)}
              alt={t.dotsSvg}
              width={PRINT_DOTS.width}
              height={PRINT_DOTS.height}
              loading="lazy"
              className="aspect-square w-full"
            />
          </div>
          <div>
            <h3 className="font-display text-heading">{t.edges.title}</h3>
            <p className="text-fg-muted mt-2 max-w-lg leading-relaxed">
              {t.edges.text}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-5 lg:col-span-5 lg:col-start-8">
          <h3 className="font-display text-heading">{t.width.title}</h3>
          <p className="text-fg-muted leading-relaxed">{t.width.text}</p>
          <p className="text-fg-muted leading-relaxed">
            <RichText locale={locale} parts={t.width.riso} />
          </p>
        </div>
      </section>
      <DitherBand from="bg-ink" to="bg-paper" />
    </>
  );
}
