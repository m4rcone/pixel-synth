"use client";

import * as React from "react";
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";

import { AlertDialogOverlay } from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

/**
 * A dialog that takes the whole window, for a tool that needs the room. It
 * is made of the alert dialog's parts (the focus stays in it, the page behind
 * is out of reach, Escape closes it), without being an alert.
 */
export function WindowDialogContent({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Content>) {
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Content
        data-slot="window-dialog-content"
        role="dialog"
        aria-modal="true"
        className={cn(
          "bg-well text-fg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 flex flex-col outline-hidden duration-200",
          className,
        )}
        {...props}
      />
    </AlertDialogPrimitive.Portal>
  );
}
