"use client";

import type { ReactNode } from "react";
import { SITE } from "@/i18n/pt-br/site";
import { SiteContext } from "@/i18n/texts";

export function SiteTextsProvider({ children }: { children: ReactNode }) {
  return <SiteContext value={SITE}>{children}</SiteContext>;
}
