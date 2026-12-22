import { PALETTE_FIGURES, type PresetId } from "@/lib/figures";
import { CARD_SIZE, renderCard } from "@/lib/og-card";
import { PALETTE_PRESETS } from "@/lib/palettes";

const SHOWN: PresetId[] = ["gameboy", "pico8", "cga-cyan-magenta", "riso"];

export const alt =
  "Four pictures, in the Game Boy, PICO-8, CGA and riso palettes";
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderCard({
    title: "Color palettes",
    text: `${PALETTE_PRESETS.length} of them, with every hex code: consoles, computers, print and photography.`,
    pictures: SHOWN.map((id) => PALETTE_FIGURES[id]),
  });
}
