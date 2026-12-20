import type { CSSProperties } from "react";

/**
 * A look's colors as a strip under its picture. Inside a `data-reveal`
 * block it loads one color at a time as it scrolls in: 360 ms per strip.
 */
export function SwatchStrip({ colors }: { colors: readonly string[] }) {
  return (
    <div
      aria-hidden="true"
      data-strip
      className="flex h-2"
      style={{ "--swatch-step": `${360 / colors.length}ms` } as CSSProperties}
    >
      {colors.map((color, index) => (
        <span
          key={index}
          className="flex-1"
          style={{ backgroundColor: color, "--i": index } as CSSProperties}
        />
      ))}
    </div>
  );
}
