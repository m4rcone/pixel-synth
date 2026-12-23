import {
  palettesMetadata,
  PalettesPage,
} from "@/components/palettes/palettes-page";

export const metadata = palettesMetadata("en");

export default function Page() {
  return <PalettesPage locale="en" />;
}
