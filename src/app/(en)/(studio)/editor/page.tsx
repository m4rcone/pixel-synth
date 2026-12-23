import {
  editorMetadata,
  EditorStructuredData,
} from "@/components/editor/editor-metadata";
import { EditorPage } from "@/components/editor/editor-page";
import { EditorTextsProvider } from "@/i18n/en/editor-provider";

export const metadata = editorMetadata("en");

export default function Page() {
  return (
    <>
      <EditorStructuredData locale="en" />
      <EditorTextsProvider>
        <EditorPage />
      </EditorTextsProvider>
    </>
  );
}
