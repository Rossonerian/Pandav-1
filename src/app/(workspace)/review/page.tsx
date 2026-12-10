// STUB(Divyansh Rai): placeholder until Divyansh Rai lands real impl
"use client";

import { useBrief } from "@/engine/store/BriefProvider";
import { RequestHighlights } from "@/components/feedback/RequestHighlights";
import { StatusChip } from "@/components/feedback/StatusChip";
import { Card } from "@/components/ui/Card";

export default function ReviewPage() {
  const { brief } = useBrief();

  return (
    <section className="space-y-6">
      <h1 className="font-heading text-3xl font-semibold text-ink">Review</h1>
      <Card className="p-6">
        <h2 className="mb-3 font-sans text-sm font-medium text-muted">Request</h2>
        <RequestHighlights request={brief.request} points={brief.points} />
      </Card>
      <Card className="p-6">
        <h2 className="mb-3 font-sans text-sm font-medium text-muted">Points</h2>
        <ul className="space-y-3">
          {brief.points.map((point) => (
            <li key={point.id} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-3">
              <StatusChip status={point.status} />
              <span className="font-sans text-sm text-ink">
                <span className="font-medium">{point.id}</span> {point.text}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
