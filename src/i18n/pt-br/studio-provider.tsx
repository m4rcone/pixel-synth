"use client";

import type { ReactNode } from "react";
import { STUDIO } from "@/i18n/pt-br/studio";
import { StudioContext } from "@/i18n/texts";

export function StudioTextsProvider({ children }: { children: ReactNode }) {
  return <StudioContext value={STUDIO}>{children}</StudioContext>;
}
