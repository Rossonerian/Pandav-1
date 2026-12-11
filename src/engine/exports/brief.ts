import type { Brief, Point } from "../types";
import { checklistGaps, exportView, section } from "./document";

/** Render the reviewed scope, preserving unanswered commitments as explicit gaps. */
export function briefToMarkdown(brief: Brief): string {
  const { header, supported, excluded, open, label } = exportView(brief);
  const bullet = (p: Point) => "- " + label(p);
  return [
    "# Project Brief",
    header,
    section("Locked", supported.filter(p => p.mode === "lock").map(bullet)),
    section("Flex", supported.filter(p => p.mode === "flex").map(bullet)),
    section("Out of scope", excluded.map(bullet)),
    section("Open questions", [
      ...open.map(p => bullet(p) + " (To be confirmed)"),
      ...checklistGaps(brief),
    ]),
  ].join("\n\n") + "\n";
}
