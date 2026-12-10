// STUB(Divyansh Raj): placeholder until Divyansh Raj lands real impl
import type { Brief } from "../types";

export { briefToMarkdown } from "./brief";
export { contextToMarkdown } from "./context";
export { planPromptToMarkdown } from "./planPrompt";

export function clientQuestionsToText(brief: Brief): string {
  return brief.clientQuestions
    .map((q, idx) => `${idx + 1}. ${q}`)
    .join("\n");
}

export function briefToJson(brief: Brief): string {
  return JSON.stringify(brief, null, 2);
}
