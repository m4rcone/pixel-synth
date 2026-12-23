import {
  privacyMetadata,
  PrivacyPage,
} from "@/components/privacy/privacy-page";

export const metadata = privacyMetadata("en");

export default function Page() {
  return <PrivacyPage locale="en" />;
}
