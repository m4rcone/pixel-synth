import { describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/locale";
import { homeTexts } from "@/i18n/pages";
import { faqLinks, isKnownHref, linksIn } from "@/lib/__tests__/known-href";
import { faqAnswerText, faqStructuredData } from "@/lib/faq";

describe.each(LOCALES)("the home's texts (%s)", (locale) => {
  const { faq, editor, print } = homeTexts(locale);

  it("have the same questions in the structured data as on the page", () => {
    const data = faqStructuredData(faq);
    expect(data.mainEntity).toHaveLength(faq.length);
    data.mainEntity.forEach((item, index) => {
      expect(item.name).toBe(faq[index].question);
      expect(item.acceptedAnswer.text).toBe(faqAnswerText(faq[index].answer));
      expect(item.acceptedAnswer.text).not.toMatch(/[<>]/);
    });
  });

  it("link to pages that exist", () => {
    for (const href of [
      ...faqLinks(faq),
      ...linksIn(editor.more),
      ...linksIn(print.width.riso),
    ]) {
      expect(isKnownHref(href), href).toBe(true);
    }
  });

  it("link to the same pages as in English", () => {
    const english = homeTexts("en");
    expect(faqLinks(faq)).toEqual(faqLinks(english.faq));
  });
});
