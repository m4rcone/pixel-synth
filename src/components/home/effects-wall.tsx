import { CrispPicture } from "@/components/crisp-picture";
import { LocaleLink } from "@/components/locale-link";
import { Loop } from "@/components/loop";
import { Unveil } from "@/components/unveil";
import { focusRing } from "@/components/ui/link-styles";
import type { Locale } from "@/i18n/locale";
import { getEffectGuide } from "@/lib/effect-guides";
import { effectHref, effectName, type EffectId } from "@/lib/effects";
import { cn } from "@/lib/utils";
import { workAlt } from "@/lib/work-guides";
import { getWork, isAnimated, workOriginal, workResult } from "@/lib/works";

/** Every effect, in three rows of twelve columns from lg. */
const WALL: readonly { effect: EffectId; span: string }[] = [
  { effect: "halftone", span: "lg:col-span-5" },
  { effect: "cmyk-halftone", span: "lg:col-span-7" },
  { effect: "ascii-art", span: "lg:col-span-4" },
  { effect: "engraving", span: "lg:col-span-4" },
  { effect: "1-bit", span: "lg:col-span-4" },
  { effect: "pixel-art", span: "lg:col-span-4" },
  { effect: "risograph", span: "lg:col-span-4" },
  { effect: "dithered-gif", span: "lg:col-span-4" },
];

export function EffectsWall({ locale }: { locale: Locale }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-12 lg:gap-x-6 lg:gap-y-14">
      {WALL.map(({ effect, span }) => (
        <li key={effect} className={cn("group relative min-w-0", span)}>
          <Picture effect={effect} locale={locale} />
          <h3 className="font-display text-heading mt-4">
            {/* Stretched over the picture. */}
            <LocaleLink
              locale={locale}
              href={effectHref(effect)}
              className={cn(
                "group-hover:underline group-hover:underline-offset-4 after:absolute after:inset-0",
                focusRing,
              )}
            >
              {effectName(effect, locale)}
            </LocaleLink>
          </h3>
          <p className="text-fg-muted mt-1.5 max-w-sm text-sm leading-relaxed">
            {getEffectGuide(effect, locale).line}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** The picture the effect's page opens with. */
function Picture({ effect, locale }: { effect: EffectId; locale: Locale }) {
  const { work: slug, focus, fine } = getEffectGuide(effect, locale).cover;
  const work = getWork(slug)!;
  const { src, still, width, height } = workResult(work);
  const picture = { width, height, alt: workAlt(work, locale), focus };
  const className = "h-52 sm:h-80 lg:h-130";
  if (isAnimated(work)) {
    return <Loop src={src} still={still} {...picture} className={className} />;
  }
  return (
    <Unveil
      original={workOriginal(work).src}
      size={{ width, height }}
      focus={focus}
      fine={fine}
    >
      <CrispPicture src={src} {...picture} fine={fine} className={className} />
    </Unveil>
  );
}
