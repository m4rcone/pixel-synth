/**
 * Product events for Google Analytics. `gtag` only exists once the visitor
 * accepts analytics (and only on production deploys), so before that, after
 * declining, and in previews and tests every call does nothing. Parameters
 * describe what was done, never the image: no pixels, file names or colors.
 * Outbound clicks (GitHub) are already counted by GA's enhanced
 * measurement.
 */
export type ExportFormat = "png" | "gif" | "svg" | "plates" | "txt";

type Events = {
  image_loaded: {
    source: "upload" | "paste" | "sample" | "sample_animated" | "work";
    animated: boolean;
  };
  /** `plates`: a ZIP with a file per ink; `txt`: an ASCII render's text. */
  export: { format: ExportFormat; scale: number };
  /**
   * `canvas`: the browser drew no image (past its canvas limits); `colors`:
   * frames past a GIF's 256 colors; `error`: anything else (logged).
   */
  export_failed: {
    format: ExportFormat;
    reason: "canvas" | "colors" | "error";
  };
  /** The shown frame copied as a PNG, at this enlargement. */
  image_copied: { scale: number };
  share_link_copied: Record<string, never>;
  preset_applied: { preset: string };
};

export function track<Name extends keyof Events>(
  name: Name,
  params: Events[Name],
) {
  if (typeof window === "undefined") return;
  window.gtag?.("event", name, params);
}
