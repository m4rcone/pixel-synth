import {
  effectsMetadata,
  EffectsPage,
} from "@/components/effects/effects-page";

export const metadata = effectsMetadata("pt-br");

export default function Page() {
  return <EffectsPage locale="pt-br" />;
}
