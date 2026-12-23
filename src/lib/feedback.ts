import type { EditorStatus } from "@/contexts/editor-context";
import { sameValue } from "@/lib/editor/history";
import { DEFAULT_SETTINGS, type EditorSettings } from "@/lib/editor/settings";
import { siteConfig } from "@/lib/site-config";

const repository = siteConfig.links.repository;

/** Bug report form (.github/ISSUE_TEMPLATE/bug.yml). */
export const BUG_REPORT_URL = `${repository}/issues/new?template=bug.yml`;

/** Ideas category of GitHub Discussions (.github/DISCUSSION_TEMPLATE/ideas.yml). */
export const FEATURE_IDEA_URL = `${repository}/discussions/new?category=ideas`;

/** Q&A category of GitHub Discussions (.github/ISSUE_TEMPLATE/config.yml). */
export const QUESTION_URL = `${repository}/discussions/new?category=q-a`;

type Size = { width: number; height: number };

export type BugReportContext = {
  settings: EditorSettings;
  status: EditorStatus;
  /** Size of the loaded image, never its pixels or name. */
  source: Size | null;
  result: Size | null;
  userAgent: string;
};

const size = ({ width, height }: Size) => `${width} × ${height} px`;

/** Settings with a line of their own in the report. */
const OWN_LINE = new Set(["algorithm", "scale"]);

/**
 * What the visitor wrote themselves: the report says that it changed and how
 * long it is, never what it says.
 */
const WRITTEN = new Set(["color.custom", "ascii.custom", "ascii.text"]);

/**
 * Every setting that isn't at its default, by its name in the code
 * ("screen.size 12"): whatever the look, it can be set up again, and a
 * setting added later is in the report from the start.
 */
function changedSettings(
  settings: object,
  defaults: object = DEFAULT_SETTINGS,
  path = "",
): string[] {
  const base = new Map(Object.entries(defaults));
  return Object.entries(settings).flatMap(([key, value]) => {
    const name = path + key;
    const before: unknown = base.get(key);
    if (OWN_LINE.has(name) || sameValue(value, before)) return [];
    if (WRITTEN.has(name)) {
      return [`${name} (not shown, ${(value as string).length} long)`];
    }
    return typeof value === "object" && value && typeof before === "object"
      ? changedSettings(value, before ?? {}, `${name}.`)
      : [`${name} ${value}`];
  });
}

/**
 * Plain-text summary of the editor state for a bug report. It describes the
 * settings and sizes only: no image data, file name, custom colors or typed
 * text.
 */
export function bugReportContext({
  settings,
  status,
  source,
  result,
  userAgent,
}: BugReportContext) {
  const { color } = settings;
  const changed = changedSettings(settings);
  const colorLine =
    color.mode === "palette"
      ? `palette ${color.palette} (match by ${color.match})`
      : color.mode === "cmyk"
        ? `CMYK, black ${Math.round(color.black * 100)}%`
        : color.mode === "rgb"
          ? "RGB"
          : `1-bit, ${settings.colorCount} dot color${settings.colorCount > 1 ? "s" : ""}, background ${settings.background ?? "transparent"}`;

  return [
    `Status: ${status}`,
    `Algorithm: ${settings.algorithm}`,
    `Color: ${colorLine}`,
    `Scale: ${settings.scale === null ? "as opened" : `${Math.round(settings.scale * 100)}%`}`,
    `Changed settings: ${changed.join(", ") || "none"}`,
    `Image: ${source ? size(source) : "none"}`,
    `Output: ${result ? size(result) : "none"}`,
    `Browser: ${userAgent}`,
  ].join("\n");
}

/** Bug report form pre-filled with the editor state. */
export function bugReportUrl(context: BugReportContext) {
  const params = new URLSearchParams({
    template: "bug.yml",
    context: bugReportContext(context),
  });
  return `${repository}/issues/new?${params}`;
}
