// STUB(Divyansh Raj): placeholder until Divyansh Raj lands real impl
import type { Brief, Kind, Status } from "./types";

export type ChecklistItem = {
  pointId: string;
  text: string;
  status: Status;
};

const CHECKLIST_KINDS = new Set<Kind>(["feature", "scope", "success", "date"]);

export function buildChecklist(brief: Brief): ChecklistItem[] {
  return brief.points
    .filter((p) => CHECKLIST_KINDS.has(p.kind))
    .map((p) => ({
      pointId: p.id,
      text: p.status === "confirmed" ? p.text : `${p.text} (To be confirmed)`,
      status: p.status,
    }));
}

export function checklistToMarkdown(brief: Brief): string {
  const items = buildChecklist(brief);
  return items.map((item) => `- [ ] ${item.text}`).join("\n");
}
