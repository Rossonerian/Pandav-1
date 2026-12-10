// STUB(Divyansh Raj): placeholder until Divyansh Raj lands real impl
import type { Brief } from "../types";

export function planPromptToMarkdown(brief: Brief): string {
  const goals = brief.points.filter((p) => p.kind === "goal");
  const confirmed = brief.points.filter(
    (p) => p.status === "confirmed" && p.kind !== "goal" && p.kind !== "constraint"
  );
  const openItems = brief.points.filter((p) => p.status !== "confirmed");
  const constraints = brief.points.filter((p) => p.kind === "constraint");

  const lines: string[] = ["# Implementation Plan Prompt", ""];

  lines.push("## Goal", "");
  if (goals.length === 0) {
    lines.push("- To be confirmed");
  } else {
    for (const g of goals) {
      lines.push(
        g.status === "confirmed" ? `- ${g.text}` : `- ${g.text} (To be confirmed)`
      );
    }
  }
  lines.push("");

  lines.push("## Confirmed Requirements", "");
  if (confirmed.length === 0) {
    lines.push("- None");
  } else {
    for (const p of confirmed) {
      lines.push(`- ${p.text}`);
    }
  }
  lines.push("");

  lines.push("## Open Items (To be confirmed)", "");
  if (openItems.length === 0) {
    lines.push("- None");
  } else {
    for (const p of openItems) {
      lines.push(`- ${p.text} (To be confirmed)`);
    }
  }
  lines.push("");

  lines.push("## Constraints", "");
  if (constraints.length === 0) {
    lines.push("- None");
  } else {
    for (const c of constraints) {
      lines.push(
        c.status === "confirmed" ? `- ${c.text}` : `- ${c.text} (To be confirmed)`
      );
    }
  }
  lines.push("");

  lines.push("## Client Questions", "");
  if (brief.clientQuestions.length === 0) {
    lines.push("- None");
  } else {
    brief.clientQuestions.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q}`);
    });
  }
  lines.push("");

  return lines.join("\n");
}
