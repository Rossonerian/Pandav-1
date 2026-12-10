// STUB(Divyansh Raj): placeholder until Divyansh Raj lands real impl
import type { Brief, Status } from "../types";

export function contextToMarkdown(brief: Brief): string {
  const counts: Record<Status, number> = {
    confirmed: 0,
    unclear: 0,
    missing: 0,
    on_hold: 0,
  };
  for (const p of brief.points) {
    counts[p.status] += 1;
  }

  const lines: string[] = [
    "# Request Context",
    "",
    "## Original Request",
    "",
    "```text",
    brief.request,
    "```",
    "",
    "## Intake",
    "",
    `- Who: ${brief.intake.who || "To be confirmed"}`,
    `- Action: ${brief.intake.action || "To be confirmed"}`,
    `- By when: ${brief.intake.byWhen || "To be confirmed"}`,
    "",
    "## Status Counts",
    "",
    `- Confirmed: ${counts.confirmed}`,
    `- Unclear: ${counts.unclear}`,
    `- Missing: ${counts.missing}`,
    `- On hold: ${counts.on_hold}`,
    "",
  ];

  return lines.join("\n");
}
