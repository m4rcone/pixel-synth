import type { Locale } from "@/i18n/locale";
import { recipeSections } from "@/lib/recipe";
import type { EditorSettings } from "@/lib/editor/settings";
import { cn } from "@/lib/utils";

/** Colors shown beside a value; a longer list is cut. */
const MAX_SWATCHES = 16;
/** More of them than this get smaller ones, to stay on the value's line. */
const FEW_SWATCHES = 6;

/** A size stays on one line: where there is no room, its label wraps. */
const isSize = (value: string) => value.endsWith(" px");

/**
 * The settings of a picture, laid out as the editor's panel lays them out:
 * its sections, its controls and the values as they read there.
 */
export function RecipePanel({
  locale,
  settings,
  size,
}: {
  locale: Locale;
  settings: EditorSettings;
  /** The size it is dithered at. */
  size: { width: number; height: number };
}) {
  return (
    <div className="divide-line border-line divide-y border-y">
      {recipeSections(settings, size, locale).map(({ name, rows }) => (
        <div
          key={name}
          className="grid grid-cols-[4rem_minmax(0,1fr)] gap-x-4 py-3"
        >
          <p className="text-section leading-6">{name}</p>
          <dl className="flex flex-col gap-1">
            {rows.map(({ label, value, colors }) => (
              <div
                key={label}
                className="flex items-start justify-between gap-3 leading-6"
              >
                <dt
                  className={cn(
                    "text-label text-fg-muted leading-6",
                    !isSize(value) && "shrink-0",
                  )}
                >
                  {label}
                </dt>
                <dd
                  className={cn(
                    "text-label flex flex-wrap items-center justify-end gap-x-2.5 text-right leading-6",
                    isSize(value) && "shrink-0 whitespace-nowrap",
                  )}
                >
                  {colors && (
                    <span aria-hidden="true" className="flex">
                      {colors.slice(0, MAX_SWATCHES).map((color, n) => (
                        <span
                          key={n}
                          className={cn(
                            "ring-line-strong ring-1 ring-inset",
                            colors.length > FEW_SWATCHES
                              ? "h-3.5 w-2"
                              : "size-3.5",
                          )}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </span>
                  )}
                  <span className="wrap-anywhere">{value}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
