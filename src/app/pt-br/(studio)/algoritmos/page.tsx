import {
  algorithmsMetadata,
  AlgorithmsPage,
} from "@/components/algorithms/algorithms-page";
import { DemoTextsProvider } from "@/i18n/pt-br/demo-provider";

export const metadata = algorithmsMetadata("pt-br");

export default function Page() {
  return (
    <DemoTextsProvider>
      <AlgorithmsPage locale="pt-br" />
    </DemoTextsProvider>
  );
}
