// STUB(Divyansh Raj): placeholder until Divyansh Raj lands real impl
import type { Brief, Kind, Point } from "../types";

const KIND_ORDER: Kind[] = [
  "goal",
  "audience",
  "scope",
  "feature",
  "style",
  "constraint",
  "date",
  "budget",
  "owner",
  "success",
  "out_of_scope",
];

const KIND_LABEL: Record<Kind, string> = {
  goal: "Goal",
  audience: "Audience",
  scope: "Scope",
  out_of_scope: "Out of scope",
  feature: "Features",
  style: "Style",
  constraint: "Constraints",
  date: "Dates",
  budget: "Budget",
  owner: "Owners",
  success: "Success",
};

export function briefToMarkdown(brief: Brief): string {
  const byKind = new Map<Kind, Point[]>();
  for (const p of brief.points) {
    const list = byKind.get(p.kind) ?? [];
    list.push(p);
    byKind.set(p.kind, list);
  }

  const lines: string[] = ["# Project Brief", ""];

  for (const kind of KIND_ORDER) {
    const pts = byKind.get(kind);
    if (!pts || pts.length === 0) continue;

    lines.push(`## ${KIND_LABEL[kind]}`, "");
    for (const p of pts) {
      if (p.status === "confirmed") {
        lines.push(`- ${p.text}`);
        if (p.evidence?.quote) {
          lines.push(`  > "${p.evidence.quote}"`);
        }
      } else {
        lines.push(`- ${p.text} (To be confirmed)`);
      }
    }
    lines.push("");
  }

  return lines.join("\n").trimEnd() + "\n";
}
