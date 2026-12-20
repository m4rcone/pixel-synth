"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, use, useState, type ComponentProps } from "react";
import { CompareSlider } from "@/components/compare-slider";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";

type Variant = { id: string; name: string };
type PerVariant<T> = Record<string, T>;

const VariantContext = createContext<{
  active: Variant;
  variants: Variant[];
  select: (id: string) => void;
} | null>(null);

function useVariants() {
  const value = use(VariantContext);
  if (!value) throw new Error("Palette variant used outside its provider");
  return value;
}

const useVariant = () => useVariants().active;

/**
 * The palette a guide page is showing, for pages that cover more than one
 * preset (Game Boy and Pocket, the two CGA palettes). The picker switches
 * every preview, caption and editor link inside the provider at once.
 */
export function PaletteVariants({
  variants,
  children,
}: {
  variants: Variant[];
  children: React.ReactNode;
}) {
  const [id, setId] = useState(variants[0].id);
  const active = variants.find((variant) => variant.id === id)!;
  return (
    <VariantContext value={{ active, variants, select: setId }}>
      {children}
    </VariantContext>
  );
}

/** Picks the palette shown; renders nothing for single-palette pages. */
export function VariantPicker({
  label,
  className,
}: {
  /** Accessible name of the group. */
  label: string;
  className?: string;
}) {
  const { active, variants, select } = useVariants();
  if (variants.length < 2) return null;
  return (
    <Segmented
      label={label}
      options={variants.map(({ id, name }) => ({ value: id, label: name }))}
      value={active.id}
      onChange={select}
      className={className}
    />
  );
}

/** The active palette's name. */
export function VariantName() {
  return useVariant().name;
}

/** Shown only while its palette is the one picked. */
export function VariantOnly({
  id,
  className,
  children,
}: {
  id: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div hidden={useVariant().id !== id} className={className}>
      {children}
    </div>
  );
}

export function VariantCompare({
  after,
  ...props
}: Omit<ComponentProps<typeof CompareSlider>, "after"> & {
  after: PerVariant<{ src: string; alt: string }>;
}) {
  return <CompareSlider {...props} after={after[useVariant().id]} />;
}

export function VariantImage({
  image,
  ...props
}: Omit<ComponentProps<typeof Image>, "src" | "alt"> & {
  image: PerVariant<{ src: string; alt: string }>;
}) {
  const { src, alt } = image[useVariant().id];
  return <Image {...props} src={src} alt={alt} />;
}

/** A file of the active palette (.hex, .gpl), as a link that saves it. */
export function VariantDownload({
  files,
  className,
  children,
}: {
  files: PerVariant<{ href: string; name: string }>;
  className?: string;
  children: React.ReactNode;
}) {
  const { href, name } = files[useVariant().id];
  return (
    <a href={href} download={name} className={className}>
      {children}
    </a>
  );
}

/** Copies the active palette's text, e.g. its hex codes. */
export function VariantCopyButton({
  texts,
  ...props
}: Omit<ComponentProps<typeof CopyButton>, "text" | "copied"> & {
  texts: PerVariant<{ text: string; copied: string }>;
}) {
  const { id } = useVariant();
  // Keyed, so "Copied" doesn't carry over to the other palette.
  return <CopyButton key={id} {...props} {...texts[id]} />;
}

/** The editor, with the active palette preselected. */
export function VariantEditorLink({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={`/editor?palette=${useVariant().id}`} className={className}>
      {children}
    </Link>
  );
}

/** "Use Game Boy Pocket in the editor", with that palette preselected. */
export function VariantEditorButton({
  verb,
  className,
}: {
  verb: string;
  className?: string;
}) {
  return (
    <Button asChild size="lg" className={className}>
      <VariantEditorLink>
        {verb} <VariantName /> in the editor
      </VariantEditorLink>
    </Button>
  );
}
