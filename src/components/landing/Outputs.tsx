"use client";

import { GlassPanel } from "@/components/glass";
import { Badge } from "@/components/ui/badge";

type Status = "Confirmed" | "Unclear" | "Missing";

const BADGE: Record<Status, { glyph: string; variant: "default" | "outline" | "secondary" }> = {
  Confirmed: { glyph: "✓", variant: "default" },
  Unclear: { glyph: "?", variant: "outline" },
  Missing: { glyph: "✕", variant: "secondary" },
};

const OUTPUTS: {
  title: string;
  body: string;
  rows: { label: string; status: Status }[];
}[] = [
  {
    title: "The brief",
    body: "Every requirement with its status and evidence.",
    rows: [
      { label: "Opening hours", status: "Confirmed" },
      { label: "Delivery area", status: "Unclear" },
      { label: "Menu sizes", status: "Missing" },
    ],
  },
  {
    title: "The client email",
    body: "Only the questions that still need an answer.",
    rows: [
      { label: "Delivery date", status: "Unclear" },
      { label: "Budget range", status: "Missing" },
      { label: "Brand colours", status: "Confirmed" },
    ],
  },
  {
    title: "The checklist",
    body: "What to confirm before you start.",
    rows: [
      { label: "Logo files", status: "Missing" },
      { label: "Sign-off contact", status: "Confirmed" },
      { label: "Revision limit", status: "Unclear" },
    ],
  },
];

export function Outputs() {
  return (
    <section aria-label="Outputs" className="bg-background px-5 pb-24 md:px-8">
      <h2 className="sr-only">What you get</h2>
      <p className="mx-auto mb-4 max-w-6xl text-xs text-muted-foreground">Example</p>
      <ul className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
        {OUTPUTS.map((output) => (
          <li key={output.title}>
            <GlassPanel className="h-full p-6">
              <h3 className="font-sub text-lg font-semibold text-foreground">{output.title}</h3>
              <p className="mt-2 text-base text-foreground">{output.body}</p>
              <ul className="mt-5 space-y-3">
                {output.rows.map((row) => (
                  <li key={row.label} className="flex items-center justify-between gap-3 text-sm text-foreground">
                    <span>{row.label}</span>
                    <Badge variant={BADGE[row.status].variant}>
                      <span aria-hidden="true">{BADGE[row.status].glyph}</span>
                      {row.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            </GlassPanel>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default Outputs;
