import {
  effectsMetadata,
  EffectsPage,
} from "@/components/effects/effects-page";

export const metadata = effectsMetadata("en");

export default function Page() {
  return <EffectsPage locale="en" />;
}
