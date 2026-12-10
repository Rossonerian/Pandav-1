// STUB(Divyansh Rai): placeholder until Divyansh Rai lands real impl
import { useState } from "react";
import type { Status } from "@/engine/types";

export const STATUS_LABEL: Record<Status, string> = {
  confirmed: "Confirmed",
  unclear: "Unclear",
  missing: "Missing",
  on_hold: "On hold",
};

const STATUS_CLASS: Record<Status, string> = {
  confirmed: "bg-confirmed-bg text-confirmed-fg border-transparent",
  unclear: "bg-unclear-bg text-unclear-fg border-transparent",
  missing: "bg-missing-bg text-missing-fg border-transparent",
  on_hold: "bg-surface text-muted border-line",
};

export function StatusChip({
  status,
  pulseKey,
}: {
  status: Status;
  pulseKey?: string | number;
}) {
  const [prevKey, setPrevKey] = useState(pulseKey);
  const [flips, setFlips] = useState(0);
  // Bump the flip counter when pulseKey changes (adjusting state during render, no effect).
  if (pulseKey !== prevKey) {
    setPrevKey(pulseKey);
    setFlips((n) => n + 1);
  }
  return (
    <span
      key={flips}
      className={`inline-flex min-h-[28px] items-center rounded-full border px-2.5 py-1 font-sans text-xs font-medium ${STATUS_CLASS[status]} ${
        flips > 0
          ? "animate-[chip-flip_240ms_ease-out] motion-reduce:animate-none"
          : ""
      }`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
