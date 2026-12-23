import type { Locale } from "@/i18n/locale";

/**
 * What the site's own controls say in the browser, on every page: the
 * buttons that open an image, a GIF's pause, the comparison with an
 * original, the cookie banner. The words of the pages themselves never
 * reach the browser's script (shell.ts, home.ts…).
 */
export const SITE = {
  locale: "en" as Locale,

  /**
   * A value as a control shows it, in this language: its decimal sign and
   * its units. The readouts (lib/editor/readouts.ts) write English.
   */
  readout: (shown: string) => shown,

  chooseImage: "Choose an image",
  dropImage: "Drop it to open it in the editor",

  playAnimation: "Play the animation",
  pauseAnimation: "Pause the animation",

  compare: {
    label: "Compare with the original",
    original: "Original",
    result: "Result",
    value: (percent: number) => `${percent}% original`,
    /** The editor's three views, on a gallery work. */
    views: "Compare",
    split: "Split",
    at: (scale: string) => `at ${scale}`,
  },

  strip: { back: "Previous works", on: "More works" },

  copy: {
    copy: "Copy",
    copied: (code: string) => `${code} copied`,
    done: "Copied",
    failed: "Not copied",
    blocked: "The browser blocked the clipboard.",
  },

  consent: {
    title: "Analytics cookies",
    text: "PixelSynth uses Google Analytics cookies to count visits and see which pages and tools are used. Your images never leave your device either way.",
    privacy: "Privacy",
    decline: "Decline",
    accept: "Accept",
    settings: "Cookie settings",
  },
};

export type SiteTexts = typeof SITE;
