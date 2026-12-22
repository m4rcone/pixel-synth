"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Crop, Ellipsis, ImageUp, Trash2 } from "lucide-react";
import { useCanvasContext } from "@/contexts/canvas-context";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useOpenOwnImage } from "@/hooks/use-image-drop";
import {
  sameImage,
  SUPPORTED_IMAGE_TYPES,
  type SourceImage,
} from "@/lib/editor/load-image";
import { renderSize } from "@/lib/editor/settings";
import { NAV_ITEMS } from "@/components/site-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { focusRing } from "@/components/ui/link-styles";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CropDialog } from "./crop-dialog";
import { iconButton } from "./history-buttons";

/** The file input behind Replace, which Cmd/Ctrl+O opens too. */
export const REPLACE_INPUT_ID = "image-replace";
/** The empty editor's file input (in the dropzone). */
export const UPLOAD_INPUT_ID = "image-upload";

const item = cn(
  "text-ui hover:bg-hover flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left transition-colors",
  focusRing,
);

/**
 * The file pill: the image's name and sizes. It shrinks, truncating the
 * name, to leave the logo and links room; from lg it sits halfway between
 * the links and the tools, and from xl at the bar's center, narrow enough to
 * clear the links (wider from 2xl, where the center is farther from them).
 */
const pill =
  "md:bg-raised md:hover:bg-hover md:flex md:h-9 md:w-auto md:max-w-md md:min-w-0 md:shrink md:gap-2 md:px-3.5 md:mr-auto lg:mx-auto xl:absolute xl:left-1/2 xl:mx-0 xl:max-w-76 xl:-translate-x-1/2 2xl:max-w-sm";

/**
 * The image's menu, behind its file pill (an ellipsis on phones): open or
 * replace it (the settings stay), crop and turn it, and discard it, which
 * asks first (undo can't bring an image back). Below lg it also carries the
 * site's places, which the top bar leaves to the editor's tools.
 */
export function ImageMenu() {
  const { status, source, settings } = useEditorState();
  const processed = source && renderSize(source.pixels, settings);
  const { discard } = useEditorActions();
  const { resetView, setCompare, setSplit } = useCanvasContext();
  const openOwn = useOpenOwnImage();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [cropping, setCropping] = useState<SourceImage | null>(null);
  // Another image took its place meanwhile: the window closes for good, not
  // until an Undo brings its image back.
  if (cropping && !sameImage(cropping, source)) setCropping(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const empty = status === "empty";

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            ref={trigger}
            type="button"
            className={cn(iconButton, source && pill)}
          >
            <Ellipsis
              className={cn("size-4.5", source && "md:hidden")}
              aria-hidden="true"
            />
            <span className="sr-only">Image menu</span>
            {source && processed && (
              <>
                <span className="text-label truncate max-md:hidden">
                  <span className="sr-only">: </span>
                  {source.name}
                </span>
                <span className="text-readout text-fg-muted shrink-0 max-xl:hidden">
                  {source.pixels.width} × {source.pixels.height}
                  {(processed.width !== source.pixels.width ||
                    processed.height !== source.pixels.height) &&
                    ` → ${processed.width} × ${processed.height}`}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className="text-fg-muted size-4 shrink-0 max-md:hidden"
                />
              </>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="center"
          aria-label="Image menu"
          className="flex w-60 flex-col p-1.5"
        >
          <nav
            aria-label="Site"
            className="border-line mb-1.5 border-b pb-1.5 lg:hidden"
          >
            <ul>
              {NAV_ITEMS.map((link) => (
                <li key={link.id}>
                  <Link
                    href={link.href}
                    aria-current={link.id === "editor" ? "page" : undefined}
                    className={cn(
                      item,
                      link.id === "editor" && "text-fg-strong font-semibold",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <button
            type="button"
            className={item}
            onClick={() => {
              setOpen(false);
              document
                .getElementById(empty ? UPLOAD_INPUT_ID : REPLACE_INPUT_ID)
                ?.click();
            }}
          >
            <ImageUp className="size-4" aria-hidden="true" />
            {empty ? "Open image…" : "Replace image…"}
          </button>
          {!empty && (
            <button
              type="button"
              className={item}
              onClick={() => {
                setOpen(false);
                setCropping(source);
              }}
            >
              <Crop className="size-4" aria-hidden="true" />
              Crop and rotate…
            </button>
          )}
          {!empty && (
            <button
              type="button"
              className={cn(item, "text-danger")}
              onClick={() => {
                setOpen(false);
                setConfirming(true);
              }}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Discard image…
            </button>
          )}
        </PopoverContent>
      </Popover>

      {!empty && (
        <input
          id={REPLACE_INPUT_ID}
          type="file"
          accept={SUPPORTED_IMAGE_TYPES.join(",")}
          tabIndex={-1}
          aria-hidden="true"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void openOwn(file, "upload");
          }}
        />
      )}

      <CropDialog
        open={cropping !== null}
        onClose={() => setCropping(null)}
        returnFocus={trigger}
      />

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent
          // The menu is gone: back to its button, or once the image is gone,
          // to the dropzone that replaces it.
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const dropzone = document.getElementById(UPLOAD_INPUT_ID);
            (dropzone ? dropzone : trigger.current)?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Discard image?</AlertDialogTitle>
            <AlertDialogDescription>
              The image, all adjustments and the processed result will be
              removed. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                discard();
                resetView();
                setCompare("result");
                setSplit(0.5);
              }}
            >
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
