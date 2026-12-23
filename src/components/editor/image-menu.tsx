"use client";

import { useRef, useState } from "react";
import { ChevronDown, Crop, Ellipsis, ImageUp, Trash2 } from "lucide-react";
import { useCanvasContext } from "@/contexts/canvas-context";
import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useOpenOwnImage } from "@/hooks/use-image-drop";
import { useEditorTexts, useLocale } from "@/i18n/texts";
import {
  sameImage,
  SUPPORTED_IMAGE_TYPES,
  type SourceImage,
} from "@/lib/editor/load-image";
import { renderSize } from "@/lib/editor/settings";
import { BAR_ROOM, navItems } from "@/lib/nav";
import { LanguageLink } from "@/components/language-link";
import { LocaleLink } from "@/components/locale-link";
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
 * them and the tools, and where there is room (BAR_ROOM) at the bar's
 * center, narrow enough to clear the links (wider from 2xl, where the center
 * is farther from them).
 */
const pill =
  "md:bg-raised md:hover:bg-hover md:flex md:h-9 md:w-auto md:max-w-md md:min-w-0 md:shrink md:gap-2 md:px-3.5 md:mr-auto lg:mx-auto 2xl:max-w-sm";

/**
 * The image's menu, behind its file pill (an ellipsis on phones): open or
 * replace it (the settings stay), crop and turn it, and discard it, which
 * asks first (undo can't bring an image back). While the top bar has no room
 * for the site's places it also carries them, and the editor in the other
 * language.
 */
export function ImageMenu() {
  const { status, source, settings } = useEditorState();
  const processed = source && renderSize(source.pixels, settings);
  const { discard } = useEditorActions();
  const { resetView, setCompare, setSplit } = useCanvasContext();
  const openOwn = useOpenOwnImage();
  const locale = useLocale();
  const { menu } = useEditorTexts();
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
            className={cn(
              iconButton,
              source && [pill, BAR_ROOM[locale].center],
            )}
          >
            <Ellipsis
              className={cn("size-4.5", source && "md:hidden")}
              aria-hidden="true"
            />
            <span className="sr-only">{menu.name}</span>
            {source && processed && (
              <>
                <span className="text-label truncate max-md:hidden">
                  <span className="sr-only">: </span>
                  {source.name}
                </span>
                <span
                  className={cn(
                    "text-readout text-fg-muted shrink-0",
                    BAR_ROOM[locale].sizes,
                  )}
                >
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
          aria-label={menu.name}
          className="flex w-60 flex-col p-1.5"
        >
          <nav
            aria-label={menu.site}
            className={cn(
              "border-line mb-1.5 border-b pb-1.5",
              BAR_ROOM[locale].menuPlaces,
            )}
          >
            <ul>
              {navItems(locale).map((link) => (
                <li key={link.id}>
                  <LocaleLink
                    locale={locale}
                    href={link.href}
                    note="tag"
                    className={item}
                  >
                    {link.label}
                  </LocaleLink>
                </li>
              ))}
              <li>
                <LanguageLink locale={locale} className={item} />
              </li>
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
            {empty ? menu.open : menu.replace}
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
              {menu.crop}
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
              {menu.discard}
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
            <AlertDialogTitle>{menu.confirm.title}</AlertDialogTitle>
            <AlertDialogDescription>{menu.confirm.text}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{menu.confirm.cancel}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                discard();
                resetView();
                setCompare("result");
                setSplit(0.5);
              }}
            >
              {menu.confirm.discard}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
