// STUB(Divyansh Raj): placeholder until Divyansh Raj lands real impl
import type { Brief } from "./types";

export function normalise(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.,!?;:'")\]}]+$/g, "");
}

export function verifyQuote(quote: string, brief: Brief): boolean {
  const normQuote = normalise(quote);
  if (!normQuote) return false;

  if (normalise(brief.request).includes(normQuote)) {
    return true;
  }

  for (const q of brief.questions) {
    if (q.answer && normalise(q.answer).includes(normQuote)) {
      return true;
    }
  }

  return false;
}
