"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useSiteTexts } from "@/i18n/texts";

/** Puts `text` on the clipboard and says so for two seconds. */
export function CopyButton({
  text,
  copied,
  children,
}: {
  text: string;
  /** Announced once copied: "4 hex codes copied". */
  copied: string;
  children: ReactNode;
}) {
  const t = useSiteTexts().copy;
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
        {state === "copied" ? t.done : state === "failed" ? t.failed : children}
      </Button>
      <span role="status" className="sr-only">
        {state === "copied" ? copied : state === "failed" ? t.blocked : ""}
      </span>
    </>
  );
}
