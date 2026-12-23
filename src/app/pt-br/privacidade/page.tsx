import {
  privacyMetadata,
  PrivacyPage,
} from "@/components/privacy/privacy-page";

export const metadata = privacyMetadata("pt-br");

export default function Page() {
  return <PrivacyPage locale="pt-br" />;
}
