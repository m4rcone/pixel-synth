"use client";

import type { ReactNode } from "react";
import { DEMO } from "@/i18n/en/demo";
import { DemoContext } from "@/i18n/texts";

export function DemoTextsProvider({ children }: { children: ReactNode }) {
  return <DemoContext value={DEMO}>{children}</DemoContext>;
}
