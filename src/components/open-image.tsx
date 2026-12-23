"use client";

import { useEffect, useState, type ChangeEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { VariantProps } from "class-variance-authority";
import { buttonVariants } from "@/components/ui/button";
import { localePath } from "@/i18n/paths";
import { useSiteTexts } from "@/i18n/texts";
import { SUPPORTED_IMAGE_TYPES } from "@/lib/editor/load-image";
import { openInEditor } from "@/lib/open-in-editor";
import { cn } from "@/lib/utils";

/**
 * A button that takes an image of the visitor's own and opens it in the
 * editor, on the settings of `href` (its English address) when it has some.
 * The label is the button; the input inside it takes the focus.
 */
export function OpenImage({
  href = "/editor",
  children,
  variant,
  size = "lg",
  className,
}: {
  href?: string;
  children?: ReactNode;
  className?: string;
} & VariantProps<typeof buttonVariants>) {
  const router = useRouter();
  const t = useSiteTexts();

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    void openInEditor(file, () => router.push(localePath(t.locale, href)));
  }

  return (
    <label
      className={cn(
        buttonVariants({ variant, size }),
        "has-focus-visible:outline-focus cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-solid",
        className,
      )}
    >
      {children ?? t.chooseImage}
      <input
        type="file"
        accept={SUPPORTED_IMAGE_TYPES.join(",")}
        onChange={choose}
        className="sr-only"
      />
    </label>
  );
}

/** Whether a drag brings files, and not something of this page's own. */
const bringsFile = (event: DragEvent) =>
  event.dataTransfer?.types.includes("Files") ?? false;

/** Takes an image dropped anywhere on the page to the editor. */
export function PageDrop({ href = "/editor" }: { href?: string }) {
  const router = useRouter();
  const t = useSiteTexts();
  const to = localePath(t.locale, href);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    // The element entered last: leaving that one is leaving the page.
    let over: EventTarget | null = null;
    window.addEventListener(
      "dragenter",
      (event) => {
        over = event.target;
        setDragging(bringsFile(event));
      },
      options,
    );
    window.addEventListener(
      "dragover",
      (event) => bringsFile(event) && event.preventDefault(),
      options,
    );
    window.addEventListener(
      "dragleave",
      (event) => event.target === over && setDragging(false),
      options,
    );
    window.addEventListener(
      "drop",
      (event) => {
        setDragging(false);
        const file = event.dataTransfer?.files[0];
        if (!file) return;
        event.preventDefault();
        void openInEditor(file, () => router.push(to));
      },
      options,
    );
    return () => controller.abort();
  }, [to, router]);

  if (!dragging) return null;
  return (
    <div className="bg-surface/90 pointer-events-none fixed inset-0 z-50 grid place-items-center p-6">
      <span
        aria-hidden="true"
        className="border-fg absolute inset-3 rounded-xl border border-dashed sm:inset-4"
      />
      <p className="font-display text-title text-center text-balance">
        {t.dropImage}
      </p>
    </div>
  );
}
