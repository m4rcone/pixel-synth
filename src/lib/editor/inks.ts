/*
 * The process inks, apart from the engine that prints them (`cmyk.ts`), so
 * the editor's controls can name them without loading it.
 */

/**
 * The four process inks, in printing order. Colors are the usual sRGB
 * stand-ins for process inks on coated paper. `offset` is each screen's
 * angle from the black screen: with black at 45°, cyan 15°, magenta 75° and
 * yellow 0°, the classic angles that keep the four screens from beating
 * into moiré (they form small rosettes instead).
 */
export const INKS = [
  { id: "cyan", name: "Cyan", color: "#00aeef", offset: -30 },
  { id: "magenta", name: "Magenta", color: "#ec008c", offset: 30 },
  { id: "yellow", name: "Yellow", color: "#fff200", offset: -45 },
  { id: "black", name: "Black", color: "#231f20", offset: 0 },
] as const;

/** Screen angle (0–180°) of an ink, given the screen angle set for black. */
export function inkAngle(screenAngle: number, offset: number) {
  return (((screenAngle + offset) % 180) + 180) % 180;
}
