import { CrispPicture, type Focus } from "@/components/crisp-picture";
import { LocaleLink } from "@/components/locale-link";
import { focusRing } from "@/components/ui/link-styles";
import type { Locale } from "@/i18n/locale";
import { fitTitle } from "@/lib/fit-title";
import { cn } from "@/lib/utils";

/** On to the next page of the same kind, with its picture. */
export function NextPage({
  locale,
  label,
  name,
  line,
  href,
  picture,
}: {
  locale: Locale;
  /** "Next effect". */
  label: string;
  name: string;
  line: string;
  href: string;
  picture: { src: string; width: number; height: number; focus?: Focus };
}) {
  return (
    <nav aria-label={label} className="px-page pt-24 pb-20 lg:py-36">
      <LocaleLink
        locale={locale}
        href={href}
        className={cn(
          "group border-line flex flex-col gap-x-10 gap-y-5 border-t pt-6 lg:flex-row-reverse lg:justify-between",
          focusRing,
        )}
      >
        <CrispPicture
          alt=""
          {...picture}
          className="h-72 shrink-0 lg:h-90 lg:w-120"
        />
        <span className="@container flex flex-col gap-2 lg:grow">
          <span className="text-fg-muted">{label}</span>
          <span
            style={fitTitle([name])}
            className="font-display text-display-fit group-hover:underline group-hover:underline-offset-8"
          >
            {name}
          </span>
          <span className="text-body text-fg-muted max-w-md">{line}</span>
        </span>
      </LocaleLink>
    </nav>
  );
}
