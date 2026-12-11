import { useState, type ComponentType } from "react";
import { Check, CircleDashed, CircleHelp, HelpCircle, Pause, type LucideProps } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Status } from "@/engine/types";

export type ChipStatus = Status | "tbc";

export const STATUS_LABEL: Record<Status, string> = {
  confirmed: "Confirmed",
  unclear: "Unclear",
  missing: "Missing",
  on_hold: "On hold",
};

export const CHIP_STATUS_LABEL: Record<ChipStatus, string> = {
  ...STATUS_LABEL,
  tbc: "To be confirmed",
};

const STATUS_CLASS: Record<ChipStatus, string> = {
  confirmed: "bg-confirmed-bg text-confirmed-fg border-confirmed-fg",
  unclear: "bg-unclear-bg text-unclear-fg border-unclear-fg",
  missing: "bg-missing-bg text-missing-fg border-missing-fg",
  on_hold: "bg-card text-muted-foreground border-muted-foreground",
  tbc: "bg-secondary text-muted-foreground border-border",
};

const STATUS_ICON: Record<ChipStatus, ComponentType<LucideProps>> = {
  confirmed: Check,
  unclear: CircleHelp,
  missing: CircleDashed,
  on_hold: Pause,
  tbc: HelpCircle,
};

export function StatusChip({
  status,
  pulseKey,
}: {
  status: ChipStatus;
  pulseKey?: string | number;
}) {
  const [prevKey, setPrevKey] = useState(pulseKey);
  const [flips, setFlips] = useState(0);
  // Bump the flip counter when pulseKey changes (adjusting state during render, no effect).
  if (pulseKey !== prevKey) {
    setPrevKey(pulseKey);
    setFlips((n) => n + 1);
  }
  const Icon = STATUS_ICON[status];
  return (
    <Badge
      variant="outline"
      className={`h-7 gap-1.5 border-[1.5px] px-2.5 py-1 font-sans text-xs font-medium transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none ${STATUS_CLASS[status]} ${
        flips === 0
          ? ""
          : flips % 2 === 1
            ? "animate-[chip-pop-a_220ms_cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:animate-none"
            : "animate-[chip-pop-b_220ms_cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:animate-none"
      }`}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {CHIP_STATUS_LABEL[status]}
    </Badge>
  );
}
