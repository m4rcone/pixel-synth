"use client";

import { createContext, use, type Context } from "react";
import type { DemoTexts } from "@/i18n/en/demo";
import type { EditorTexts } from "@/i18n/en/editor";
import type { SiteTexts } from "@/i18n/en/site";
import type { StudioTexts } from "@/i18n/en/studio";

/**
 * How the browser gets its texts: from providers above it. Each language has
 * its own (en/site-provider.tsx…), and only that language's pages load
 * them. What the server draws reads them from pages.ts.
 */

function useTexts<Texts>(context: Context<Texts | null>, name: string): Texts {
  const texts = use(context);
  if (!texts) throw new Error(`No provider of the ${name} texts`);
  return texts;
}

/** On every page: around the whole of it. */
export const SiteContext = createContext<SiteTexts | null>(null);
export const useSiteTexts = () => useTexts(SiteContext, "site");

/** The language of the page. */
export const useLocale = () => useSiteTexts().locale;

/** On the studio's pages, which share the editor's state. */
export const StudioContext = createContext<StudioTexts | null>(null);
export const useStudioTexts = () => useTexts(StudioContext, "studio");

/** On the algorithms' library alone: its error diffusion, slowed down. */
export const DemoContext = createContext<DemoTexts | null>(null);
export const useDemoTexts = () => useTexts(DemoContext, "demo");

/** On the editor's page alone: its panel, menus and windows. */
export const EditorTextsContext = createContext<EditorTexts | null>(null);
export const useEditorTexts = () => useTexts(EditorTextsContext, "editor");
