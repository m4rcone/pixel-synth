"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** Puts `text` on the clipboard and says so for two seconds. */
export function CopyButton({
  text,
  copied,
  className,
  children,
}: {
  text: string;
  /** Announced once copied: "4 hex codes copied". */
  copied: string;
  className?: string;
  children: ReactNode;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <>
      <Button
        type="button"
        variant="quiet"
        size="sm"
        className={className}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setState("copied");
          } catch {
            setState("failed");
          }
        }}
      >
        {state === "copied" ? (
          <Check aria-hidden="true" />
        ) : (
          <Copy aria-hidden="true" />
        )}
        {state === "copied"
          ? "Copied"
          : state === "failed"
            ? "Not copied"
            : children}
      </Button>
      <span role="status" className="sr-only">
        {state === "copied"
          ? copied
          : state === "failed"
            ? "The browser blocked the clipboard."
            : ""}
      </span>
    </>
  );
}
