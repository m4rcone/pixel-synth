import type { ReactNode } from "react";
import { PageTransition } from "@/components/page-transition";
import { Toaster } from "@/components/ui/toast";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { CanvasProvider } from "@/contexts/canvas-context";
import { EditorProvider } from "@/contexts/editor-context";

/**
 * Around the studio's pages, in either language. The editor providers live
 * here (in the group's layout, not the editor's) so that navigating between
 * studio pages (e.g. Editor <-> Algorithms) keeps the uploaded image and all
 * adjustments instead of unmounting and resetting them.
 */
export function StudioFrame({ children }: { children: ReactNode }) {
  return (
    <CanvasProvider>
      <Toaster>
        <EditorProvider>
          <UnsavedChangesGuard />
          <PageTransition by="page">{children}</PageTransition>
        </EditorProvider>
      </Toaster>
    </CanvasProvider>
  );
}
