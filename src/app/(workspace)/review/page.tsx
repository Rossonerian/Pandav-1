// STUB(Divyansh Rai): placeholder until Divyansh Rai lands real impl
"use client";

import { useState } from "react";
import { useBrief } from "@/engine/store/BriefProvider";
import type { Point, Status } from "@/engine/types";
import { RequestHighlights } from "@/components/feedback/RequestHighlights";
import { StatusChip, STATUS_LABEL } from "@/components/feedback/StatusChip";
import { Card } from "@/components/ui/card";
import { GlassButton } from "@/components/glass/GlassButton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

type Filter = "all" | Exclude<Status, "on_hold">;

const FILTERS: Filter[] = ["all", "confirmed", "unclear", "missing"];

const GROUP_ORDER: Status[] = ["confirmed", "unclear", "missing", "on_hold"];

export default function ReviewPage() {
  const { brief } = useBrief();
  const [filter, setFilter] = useState<Filter>("all");

  const countFor = (f: Filter) =>
    f === "all" ? brief.points.length : brief.points.filter((p) => p.status === f).length;

  const visible = brief.points.filter((p) => filter === "all" || p.status === filter);
  const groups = GROUP_ORDER.map((status) => ({
    status,
    points: visible.filter((p) => p.status === status),
  })).filter((group) => group.points.length > 0);

  return (
    <section className="space-y-6">
      <h1 className="font-display text-[32px] font-bold leading-10 text-foreground">Review</h1>

      <Card className="p-6">
        <h2 className="mb-3 font-sub text-lg text-foreground">Request</h2>
        <RequestHighlights request={brief.request} points={brief.points} />
      </Card>

      <div className="space-y-3">
        <ToggleGroup
          aria-label="Filter points by status"
          value={[filter]}
          onValueChange={(next: string[]) => {
            const picked = next[0] as Filter | undefined;
            if (picked) setFilter(picked);
          }}
          className="flex-wrap"
        >
          {FILTERS.map((f) => (
            <ToggleGroupItem
              key={f}
              value={f}
              className="min-h-11 rounded-full border-2 border-foreground px-4 font-sans text-sm transition-colors duration-200 ease-out motion-reduce:transition-none aria-pressed:bg-primary aria-pressed:text-primary-foreground data-[pressed]:bg-primary data-[pressed]:text-primary-foreground"
            >
              {f === "all" ? "All" : STATUS_LABEL[f]} ({countFor(f)})
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        {groups.length === 0 ? (
          <Card className="p-6">
            <p className="font-sans text-base text-foreground">No points in this view yet.</p>
          </Card>
        ) : (
          groups.map((group) => (
            <Card key={group.status} className="space-y-3 p-6">
              <h2 className="font-sub text-lg text-foreground">
                {STATUS_LABEL[group.status]} ({group.points.length})
              </h2>
              <ul className="space-y-3">
                {group.points.map((point) => (
                  <PointRow key={point.id} point={point} />
                ))}
              </ul>
            </Card>
          ))
        )}
      </div>

      <GlassButton variant="primary" href="/interview">
        Start the interview
      </GlassButton>
    </section>
  );
}

function PointRow({ point }: { point: Point }) {
  const quote = point.evidence?.quote ?? "";
  return (
    <li className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
        <StatusChip status={point.status} />
        <span className="font-sans text-base text-foreground">
          <span className="font-bold">{point.id}</span> {point.text}
        </span>
      </div>
      <Accordion>
        <AccordionItem value={point.id}>
          <AccordionTrigger
            aria-label={`Evidence for ${point.id}`}
            className="min-h-11 font-sans"
          >
            Evidence</AccordionTrigger>
          <AccordionContent>
            {quote ? (
              <blockquote className="border-l-2 border-foreground pl-3 font-mono text-sm leading-relaxed text-foreground">
                {quote}
              </blockquote>
            ) : (
              <p className="font-sans text-sm text-muted-foreground">No evidence recorded.</p>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </li>
  );
}
