"use client";

import { useState } from "react";
import { useBrief } from "@/engine/store/BriefProvider";
import { Card } from "@/components/ui/Card";
import { RequestHighlights } from "@/components/feedback/RequestHighlights";
import { BriefEditor } from "./BriefEditor";
import { HandoffPanel } from "./HandoffPanel";
import { InterviewThread } from "./InterviewThread";

export default function InterviewPage() {
  const { brief, hydrated } = useBrief();
  const [activePointId, setActivePointId] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8">
        <p className="font-sans text-sm text-muted">Loading your brief…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="mb-6 font-heading text-2xl font-bold text-ink">
        Interview
      </h1>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1fr_1.3fr_1fr]">
        <section aria-labelledby="request-pane-heading" className="flex flex-col gap-3">
          <h2
            id="request-pane-heading"
            className="font-heading text-lg font-semibold text-ink"
          >
            Request
          </h2>
          <Card className="p-4">
            <RequestHighlights
              request={brief.request}
              points={brief.points}
              focusPointId={activePointId}
              onSelect={setActivePointId}
            />
          </Card>
        </section>

        <InterviewThread onActivePointChange={setActivePointId} />

        <BriefEditor activePointId={activePointId} />
      </div>

      <HandoffPanel />
    </div>
  );
}
