import {
  editorMetadata,
  EditorStructuredData,
} from "@/components/editor/editor-metadata";
import { EditorPage } from "@/components/editor/editor-page";
import { EditorTextsProvider } from "@/i18n/pt-br/editor-provider";

export const metadata = editorMetadata("pt-br");

export default function Page() {
  return (
    <>
      <EditorStructuredData locale="pt-br" />
      <EditorTextsProvider>
        <EditorPage />
      </EditorTextsProvider>
    </>
  );
}
