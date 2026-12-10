"use client";

import { useState } from "react";
import { useBrief } from "@/engine/store/BriefProvider";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RequestHighlights } from "@/components/feedback/RequestHighlights";
import { BriefEditor } from "./BriefEditor";
import { HandoffPanel } from "./HandoffPanel";
import { InterviewThread } from "./InterviewThread";

export default function InterviewPage() {
  const { brief, hydrated } = useBrief();
  const [activePointId, setActivePointId] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
        <span className="sr-only" role="status">
          Loading your brief
        </span>
        <Skeleton className="mb-6 h-10 w-40" />
        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)_360px]">
          <Skeleton aria-hidden="true" className="h-64 w-full" />
          <Skeleton aria-hidden="true" className="h-96 w-full" />
          <Skeleton aria-hidden="true" className="h-64 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
      <header className="mb-6">
        <h1 className="font-display text-3xl font-bold leading-10 text-foreground">
          Interview
        </h1>
        <p className="mt-1 font-sans text-base text-muted-foreground">
          Answer one question at a time. Your brief updates as you go.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)_360px]">
        <section
          aria-labelledby="request-pane-heading"
          className="order-2 flex min-w-0 flex-col gap-3 lg:sticky lg:top-6 lg:order-none lg:self-start"
        >
          <h2
            id="request-pane-heading"
            className="font-display text-lg font-semibold text-foreground"
          >
            Request
          </h2>
          <Card className="stroke-card p-4">
            <RequestHighlights
              request={brief.request}
              points={brief.points}
              focusPointId={activePointId}
              onSelect={setActivePointId}
            />
          </Card>
        </section>

        <div className="order-1 min-w-0 lg:order-none">
          <InterviewThread onActivePointChange={setActivePointId} />
        </div>

        <div className="order-3 min-w-0 lg:order-none">
          <BriefEditor activePointId={activePointId} />
        </div>
      </div>

      <HandoffPanel />
    </div>
  );
}
