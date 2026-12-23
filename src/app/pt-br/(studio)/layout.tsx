import type { ReactNode } from "react";
import { StudioFrame } from "@/components/studio-frame";
import { StudioTextsProvider } from "@/i18n/pt-br/studio-provider";

export default function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <StudioTextsProvider>
      <StudioFrame>{children}</StudioFrame>
    </StudioTextsProvider>
  );
}
