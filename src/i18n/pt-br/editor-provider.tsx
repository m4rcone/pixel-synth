"use client";

import type { ReactNode } from "react";
import { EDITOR } from "@/i18n/pt-br/editor";
import { EditorTextsContext } from "@/i18n/texts";

export function EditorTextsProvider({ children }: { children: ReactNode }) {
  return <EditorTextsContext value={EDITOR}>{children}</EditorTextsContext>;
}
