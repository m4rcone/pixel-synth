import { PageTransition } from "@/components/page-transition";
import { Toaster } from "@/components/ui/toast";
import { CanvasProvider } from "@/contexts/canvas-context";
import { EditorProvider } from "@/contexts/editor-context";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";

export default function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The editor providers live here (not in editor/layout) so that navigating
  // between studio pages (e.g. Editor <-> Algorithms) keeps the uploaded image
  // and all adjustments instead of unmounting and resetting them.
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
