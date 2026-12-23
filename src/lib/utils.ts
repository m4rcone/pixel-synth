import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge about custom utilities so they are not mistaken for
// text colors and dropped when merged with one.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        "text-label",
        "text-hint",
        "text-section",
        "text-readout",
        "text-ui",
        "text-eyebrow",
        "text-display",
        "text-display-fit",
        "text-title",
        "text-title-fit",
        "text-heading",
        "text-heading-fit",
        "text-body",
        "text-cta",
        "text-wordmark-fill",
      ],
      shadow: [{ shadow: ["panel"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
