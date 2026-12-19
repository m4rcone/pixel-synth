import { MARK_CELLS } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** The Bayer-ramp mark (src/lib/brand.ts): a 4×4 threshold map's ramp. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 4 4"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={cn("size-5 shrink-0", className)}
    >
      <g fill="currentColor">
        {MARK_CELLS.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
        ))}
      </g>
    </svg>
  );
}

/** Mark + wordmark. The visible name doubles as the link's accessible name. */
export function Logo({
  className,
  wordmarkClassName,
}: {
  className?: string;
  wordmarkClassName?: string;
}) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className="max-md:size-4.5" />
      <span
        className={cn(
          "font-display text-body tracking-wordmark leading-5 font-bold md:text-lg md:leading-5",
          wordmarkClassName,
        )}
      >
        PixelSynth
      </span>
    </span>
  );
}
