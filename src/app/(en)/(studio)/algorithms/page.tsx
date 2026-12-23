import {
  algorithmsMetadata,
  AlgorithmsPage,
} from "@/components/algorithms/algorithms-page";
import { DemoTextsProvider } from "@/i18n/en/demo-provider";

export const metadata = algorithmsMetadata("en");

export default function Page() {
  return (
    <DemoTextsProvider>
      <AlgorithmsPage locale="en" />
    </DemoTextsProvider>
  );
}
