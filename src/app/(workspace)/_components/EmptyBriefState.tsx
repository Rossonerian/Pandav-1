"use client";

import { useRouter } from "next/navigation";
import { FileQuestion } from "lucide-react";
import { useBriefs } from "@/engine/store/BriefProvider";
import { Card } from "@/components/ui/card";
import { GlassButton } from "@/components/glass/GlassButton";

/** Shown by review and interview when no brief is open (or the open brief has no request). */
export function EmptyBriefState() {
  const router = useRouter();
  const { createBrief, activeId } = useBriefs();
  return (
    <Card className="mx-auto max-w-xl items-center gap-4 rounded-xl p-8 text-center">
      <FileQuestion aria-hidden="true" className="size-10 text-muted-foreground" />
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold text-foreground">No brief open</h1>
        <p className="font-sans text-base text-muted-foreground">
          Open a brief from your dashboard, or start a new one by pasting a client request.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <GlassButton variant="glass" href="/dashboard">
          Go to dashboard
        </GlassButton>
        <GlassButton
          variant="primary"
          onClick={() => {
            if (!activeId) createBrief();
            router.push("/intake");
          }}
        >
          Start a new brief
        </GlassButton>
      </div>
    </Card>
  );
}
