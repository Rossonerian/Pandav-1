"use client";

import { useBrief } from "@/engine/store/BriefProvider";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { GlassButton } from "@/components/glass/GlassButton";

const ROWS = [
  { key: "who", label: "Who" },
  { key: "action", label: "Action" },
  { key: "byWhen", label: "By when" },
] as const;

export default function IntakePage() {
  const { brief, hydrated } = useBrief();
  if (!hydrated) {
    return (
      <section className="space-y-6" aria-busy="true">
        <h1 className="font-display text-[32px] font-bold leading-10 text-foreground">Intake</h1>
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-36 w-full" />
      </section>
    );
  }

  const hasRequest = brief.request.trim().length > 0;

  return (
    <section className="space-y-6">
      <h1 className="font-display text-[32px] font-bold leading-10 text-foreground">Intake</h1>

      {hasRequest ? (
        <>
          <Card className="p-6">
            <h2 className="mb-3 font-sub text-lg text-foreground">Client request</h2>
            <p className="whitespace-pre-wrap font-sans text-base leading-[26px] text-foreground">
              {brief.request}
            </p>
          </Card>

          <div className="space-y-2">
            <h2 className="px-1 font-sub text-lg text-foreground">Intake details</h2>
            <ul className="stroke-card divide-y divide-foreground/15 overflow-hidden">
              {ROWS.map((row) => {
                const value = brief.intake[row.key].trim();
                return (
                  <li key={row.key} className="flex min-h-11 items-center justify-between gap-4 px-4 py-3">
                    <span className="font-sans text-base text-foreground">{row.label}</span>
                    <span className="min-w-0 break-words text-right font-sans text-base text-muted-foreground">
                      {value || "Not set"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      ) : (
        <Card className="space-y-4 p-6">
          <p className="font-sans text-base text-foreground">
            No request yet. Add the client request in the interview to begin.
          </p>
        </Card>
      )}

      <GlassButton variant="primary" href="/interview">
        Start the interview
      </GlassButton>
    </section>
  );
}
