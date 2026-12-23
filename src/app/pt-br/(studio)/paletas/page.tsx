import {
  palettesMetadata,
  PalettesPage,
} from "@/components/palettes/palettes-page";

export const metadata = palettesMetadata("pt-br");

export default function Page() {
  return <PalettesPage locale="pt-br" />;
}
