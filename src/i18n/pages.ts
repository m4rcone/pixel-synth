/**
 * The texts of every language, for what the server draws. Nothing that runs
 * in the browser imports this: a component there reads its texts from the
 * providers above it (texts.tsx), so a page loads one language. A unit test
 * follows the imports.
 */

import { EFFECT_PAGES as EFFECT_PAGES_EN } from "@/i18n/en/effects";
import { HOME as HOME_EN } from "@/i18n/en/home";
import { PANEL as PANEL_EN } from "@/i18n/en/panel";
import { PRIVACY as PRIVACY_EN } from "@/i18n/en/privacy";
import { RECIPE as RECIPE_EN } from "@/i18n/en/recipe";
import { SHELL as SHELL_EN } from "@/i18n/en/shell";
import { SITE as SITE_EN } from "@/i18n/en/site";
import type { Locale } from "@/i18n/locale";
import { EFFECT_PAGES as EFFECT_PAGES_PT_BR } from "@/i18n/pt-br/effects";
import { HOME as HOME_PT_BR } from "@/i18n/pt-br/home";
import { PANEL as PANEL_PT_BR } from "@/i18n/pt-br/panel";
import { PRIVACY as PRIVACY_PT_BR } from "@/i18n/pt-br/privacy";
import { RECIPE as RECIPE_PT_BR } from "@/i18n/pt-br/recipe";
import { SHELL as SHELL_PT_BR } from "@/i18n/pt-br/shell";
import { SITE as SITE_PT_BR } from "@/i18n/pt-br/site";

export const panelTexts = (locale: Locale) =>
  ({ en: PANEL_EN, "pt-br": PANEL_PT_BR })[locale];

export const recipeTexts = (locale: Locale) =>
  ({ en: RECIPE_EN, "pt-br": RECIPE_PT_BR })[locale];

/** The browser's texts, where the server writes one of them itself. */
export const siteTexts = (locale: Locale) =>
  ({ en: SITE_EN, "pt-br": SITE_PT_BR })[locale];

export const shellTexts = (locale: Locale) =>
  ({ en: SHELL_EN, "pt-br": SHELL_PT_BR })[locale];

export const homeTexts = (locale: Locale) =>
  ({ en: HOME_EN, "pt-br": HOME_PT_BR })[locale];

export const effectTexts = (locale: Locale) =>
  ({ en: EFFECT_PAGES_EN, "pt-br": EFFECT_PAGES_PT_BR })[locale];

export const privacyTexts = (locale: Locale) =>
  ({ en: PRIVACY_EN, "pt-br": PRIVACY_PT_BR })[locale];
