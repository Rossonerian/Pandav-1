// Stand-in by Hardhik for Rai's component; Rai to review/replace.

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export type WipFeature = "scope-check" | "client-link" | "intake-import";

const FEATURE_COPY: Record<
  WipFeature,
  { title: string; line: string }
> = {
  "scope-check": {
    title: "Scope Creep Check",
    line: "Our scope-creep detector is still wearing a hard hat and arguing with a tape measure.",
  },
  "client-link": {
    title: "Client Live Link",
    line: "We're still laying the fiber cable between your desk and your client's inbox.",
  },
  "intake-import": {
    title: "Voice & Chat Intake",
    line: "Teaching the parser to translate three-minute voice notes and 47-message Slack threads.",
  },
};

export function UnderConstruction({ feature }: { feature: WipFeature }) {
  const { title, line } = FEATURE_COPY[feature];

  return (
    <section
      role="status"
      aria-label={`${title} — Coming in Round 3`}
      className="relative overflow-hidden rounded-xl border border-amber-500/40 bg-amber-500/10"
    >
      <div
        aria-hidden="true"
        className="h-2 w-full bg-[repeating-linear-gradient(-45deg,theme(colors.amber.500)_0_10px,theme(colors.neutral.900)_10px_20px)]"
      />
      <Card className="rounded-none border-0 bg-transparent p-4 shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-sub text-base font-bold text-foreground">
            {title}
          </h3>
          <Badge variant="outline" className="border-amber-500/50 text-amber-700 dark:text-amber-300">
            Coming in Round 3
          </Badge>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{line}</p>
      </Card>
    </section>
  );
}
