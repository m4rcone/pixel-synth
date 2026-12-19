import { cn } from "@/lib/utils";

/**
 * A dithered seam between two materials: the upper one (`from`, the band's
 * own background) turns into the lower one (`to`) through a Bayer 4×4 screen
 * on 4 px cells, 64 to 96 px tall. Decoration only.
 */
export function DitherBand({
  from,
  to,
  className,
}: {
  /** Classes that paint the upper material, e.g. "bg-surface". */
  from: string;
  /** Classes that paint the lower material, e.g. "inverse". */
  to: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn("h-16 shrink-0 md:h-18 lg:h-24", from, className)}
    >
      <div className={cn("dither-ramp size-full", to)} />
    </div>
  );
}
