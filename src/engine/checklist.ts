import { computeClarity } from "./clarity";
import type { Brief, Kind, Point, Priority, Status } from "./types";

export type ChecklistItem = {
  pointId: string;
  text: string;
  status: Status;
};

type Field = {
  text: string;
  kind: Kind;
  priority: Priority;
  present: (point: Point) => boolean;
};

const signOff = /\b(sign(?:s|ed|ing)?[ -]?off|final say|approv(?:e[rsd]?|al|ing))\b/i;
const content = /\b(content|copy|photos?|images?|assets?|text|copywriting)\b/i;
const produces = /\b(writes?|provides?|supplies|supply|creates?|owns?|content owner)\b/i;

// These are questions to review. A matching field may still be unresolved.
const fields: Field[] = [
  {
    text: "Deliverable", kind: "goal", priority: "must",
    present: (p) => p.kind === "goal" ||
      (p.kind === "scope" && /\b(deliverables?|website|app|redesign)\b/i.test(p.text)),
  },
  {
    text: "Pages/screens", kind: "scope", priority: "should",
    present: (p) => (p.kind === "scope" || p.kind === "feature" || p.kind === "goal") &&
      /\b(pages?|screens?|homepage|site[ -]?map)\b/i.test(p.text),
  },
  {
    text: "Features", kind: "feature", priority: "should",
    present: (p) => p.kind === "feature" ||
      (p.kind === "scope" && /\b(features?|functionality)\b/i.test(p.text)),
  },
  {
    text: "Content owner", kind: "owner", priority: "should",
    present: (p) => p.kind === "owner" && content.test(p.text) &&
      (!signOff.test(p.text) || produces.test(p.text)),
  },
  { text: "Deadline", kind: "date", priority: "must", present: (p) => p.kind === "date" },
  { text: "Budget", kind: "budget", priority: "must", present: (p) => p.kind === "budget" },
  {
    text: "Sign-off", kind: "owner", priority: "should",
    present: (p) => p.kind === "owner" && signOff.test(p.text),
  },
  { text: "Success criteria", kind: "success", priority: "should", present: (p) => p.kind === "success" },
];

// A specific exclusion like "No checkout page" does not exclude every page.
function excludedField(text: string): string {
  return text.trim().toLowerCase()
    .replace(/^(?:no (?:new )?|without |exclude )/, "")
    .replace(/[.!?]+$/, "")
    .replace(/^(?:pages?|screens?|pages (?:or|and) screens)$/, "pages/screens")
    .replace(/^sign[ -]?off$/, "sign-off");
}

/** Append missing checklist fields once, preserving existing points and their IDs. */
export function addMissingPoints(brief: Brief): Brief {
  const excluded = new Set(brief.points
    .filter((p) => p.kind === "out_of_scope")
    .map((p) => excludedField(p.text)));
  const missing = fields.filter((field) =>
    !excluded.has(field.text.toLowerCase()) && !brief.points.some(field.present)
  );
  if (!missing.length) return brief;

  // Never hide a dangling prerequisite by giving its ID to an unrelated gap.
  const taken = new Set(brief.points.flatMap((p) => [p.id, ...p.blocks]));
  let next = 1;
  const gaps = missing.map(({ text, kind, priority }): Point => {
    while (taken.has("P" + next)) next++;
    return {
      id: "P" + next++, text, kind, priority, status: "missing", mode: "unset",
      owner: "me", evidence: null, vagueWords: [], blocks: [], editedByUser: false,
    };
  });
  const points = [...brief.points, ...gaps];
  return {
    ...brief,
    points,
    clarity: computeClarity(points),
    readback: { ...brief.readback, status: "draft" },
  };
}

const checklistKinds = new Set(fields.map((field) => field.kind));

/** Show checklist fields and gaps without presenting exclusions as work. */
export function buildChecklist(brief: Brief): ChecklistItem[] {
  return addMissingPoints(brief).points
    .filter((p) => checklistKinds.has(p.kind))
    .map((p) => ({
      pointId: p.id,
      text: p.status === "confirmed" ? p.text : `${p.text} (To be confirmed)`,
      status: p.status,
    }));
}

/** Keep each user-supplied item on one line of literal Markdown. */
export function checklistToMarkdown(brief: Brief): string {
  return buildChecklist(brief).map(({ text }) => {
    const literal = text.replace(/\s+/g, " ").replace(/[\\`*_[\]<>~|]/g, "\\$&");
    return `- [ ] ${literal}`;
  }).join("\n");
}
