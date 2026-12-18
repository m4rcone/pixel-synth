"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SidebarProvider } from "@/components/ui/sidebar";

const EDITOR = "/editor";

/**
 * The studio sidebar, collapsed to its icons in the editor so the image
 * gets the width (the control panel already takes the right side). Leaving
 * the editor opens it again, unless it was toggled by hand meanwhile.
 * Phones show it as a sheet either way.
 */
export function StudioSidebarProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const inEditor = pathname === EDITOR;
  // From the path at first render too, so a prerendered editor arrives
  // collapsed instead of folding up after hydration.
  const [open, setOpen] = useState(!inEditor);
  const [collapsedForEditor, setCollapsedForEditor] = useState(inEditor);
  const [path, setPath] = useState(pathname);

  if (pathname !== path) {
    setPath(pathname);
    const wasInEditor = path === EDITOR;
    if (inEditor && !wasInEditor && open) {
      setOpen(false);
      setCollapsedForEditor(true);
    } else if (wasInEditor && !inEditor && collapsedForEditor) {
      setOpen(true);
      setCollapsedForEditor(false);
    }
  }

  return (
    <SidebarProvider
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setCollapsedForEditor(false);
      }}
    >
      {children}
    </SidebarProvider>
  );
}
