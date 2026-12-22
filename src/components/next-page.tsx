import Link from "next/link";
import { CrispPicture, type Focus } from "@/components/crisp-picture";
import { focusRing } from "@/components/ui/link-styles";
import { cn } from "@/lib/utils";

/** On to the next page of the same kind, with its picture. */
export function NextPage({
  label,
  name,
  line,
  href,
  picture,
}: {
  /** "Next effect". */
  label: string;
  name: string;
  line: string;
  href: string;
  picture: { src: string; width: number; height: number; focus?: Focus };
}) {
  return (
    <nav aria-label={label} className="px-page pt-24 pb-20 lg:py-36">
      <Link
        href={href}
        className={cn(
          "group border-line flex flex-col gap-x-10 gap-y-5 border-t pt-6 lg:flex-row-reverse lg:justify-between",
          focusRing,
        )}
      >
        <CrispPicture
          alt=""
          {...picture}
          className="h-72 shrink-0 lg:h-90 lg:w-120"
        />
        <span className="flex flex-col gap-2">
          <span className="text-fg-muted">{label}</span>
          <span className="font-display text-display group-hover:underline group-hover:underline-offset-8">
            {name}
          </span>
          <span className="text-body text-fg-muted max-w-md">{line}</span>
        </span>
      </Link>
    </nav>
  );
}
