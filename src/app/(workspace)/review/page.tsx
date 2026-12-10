// STUB(Divyansh Rai): placeholder until Divyansh Rai lands real impl
"use client";

import { useState } from "react";
import { useBrief } from "@/engine/store/BriefProvider";
import type { Point, Status } from "@/engine/types";
import { RequestHighlights } from "@/components/feedback/RequestHighlights";
import { StatusChip, STATUS_LABEL } from "@/components/feedback/StatusChip";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { GlassButton } from "@/components/glass/GlassButton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { EmptyBriefState } from "../_components/EmptyBriefState";
import { PageHeader } from "../_components/PageHeader";

type Filter = "all" | Exclude<Status, "on_hold">;

const FILTERS: Filter[] = ["all", "confirmed", "unclear", "missing"];

const GROUP_ORDER: Status[] = ["confirmed", "unclear", "missing", "on_hold"];

const BORDER_CLASS: Record<Status, string> = {
  confirmed: "border-l-status-confirmed",
  unclear: "border-l-status-unclear",
  missing: "border-l-status-missing",
  on_hold: "border-l-muted-foreground",
};

export default function ReviewPage() {
  const { brief, hydrated } = useBrief();
  const [filter, setFilter] = useState<Filter>("all");

  if (!hydrated) {
    return (
      <section className="space-y-6 sm:space-y-8" aria-busy="true">
        <span className="sr-only" role="status">
          Loading your brief
        </span>
        <Skeleton aria-hidden="true" className="h-16 w-full max-w-md" />
        <Skeleton aria-hidden="true" className="h-40 w-full" />
        <Skeleton aria-hidden="true" className="h-48 w-full" />
      </section>
    );
  }

  if (brief.request.trim().length === 0) return <EmptyBriefState />;

  const countFor = (f: Filter) =>
    f === "all" ? brief.points.length : brief.points.filter((p) => p.status === f).length;

  const openCount = brief.points.filter(
    (p) => p.status === "unclear" || p.status === "missing"
  ).length;

  const visible = brief.points.filter((p) => filter === "all" || p.status === filter);
  const groups = GROUP_ORDER.map((status) => ({
    status,
    points: visible.filter((p) => p.status === status),
  })).filter((group) => group.points.length > 0);

  return (
    <section className="space-y-6 sm:space-y-8">
      <PageHeader
        step={2}
        title="Review"
        description="Check what we found in the request before the interview."
        action={
          <GlassButton variant="primary" href="/interview">
            Start the interview
          </GlassButton>
        }
      />

      <Card className="gap-3 rounded-xl p-6">
        <h2 className="font-sub text-lg text-foreground">Request</h2>
        <RequestHighlights request={brief.request} points={brief.points} />
      </Card>

      <div className="space-y-4">
        <div className="sticky top-14 z-30 -mx-4 border-b border-border bg-background/90 px-4 py-2 backdrop-blur">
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
                className="min-h-11 rounded-full border border-border px-4 font-sans text-sm transition-colors duration-200 ease-out focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none aria-pressed:bg-primary aria-pressed:text-primary-foreground data-[pressed]:bg-primary data-[pressed]:text-primary-foreground"
              >
                {f === "all" ? "All" : STATUS_LABEL[f]} ({countFor(f)})
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        {groups.length === 0 ? (
          <Card className="rounded-xl p-6">
            <p className="font-sans text-base text-foreground">
              {brief.points.length === 0
                ? "No requirements yet. Go back to Intake and try the sample request to see the full flow."
                : "No points in this view yet."}
            </p>
          </Card>
        ) : (
          groups.map((group) => (
            <Card key={group.status} className="gap-3 rounded-xl p-6">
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

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-sans text-base text-foreground">
          {openCount === 0
            ? "Nothing unclear or missing."
            : `${openCount} ${openCount === 1 ? "point is" : "points are"} unclear or missing.`}
        </p>
        <GlassButton variant="primary" href="/interview">
          Next: Start the interview
        </GlassButton>
      </div>
    </section>
  );
}

function PointRow({ point }: { point: Point }) {
  const quote = point.evidence?.quote ?? "";
  return (
    <li className={`space-y-2 border-l-4 pl-4 ${BORDER_CLASS[point.status]}`}>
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
            Evidence
          </AccordionTrigger>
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
