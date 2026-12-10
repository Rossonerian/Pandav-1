"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  briefToMarkdown,
  buildChecklist,
  checklistToMarkdown,
  clientQuestionsToText,
} from "@/engine";
import { useBrief } from "@/engine/store/BriefProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { ClarityBar } from "@/components/feedback/ClarityBar";
import { StatusChip } from "@/components/feedback/StatusChip";

type ViewMode = "brief" | "checklist";

export function BriefEditor({
  activePointId,
}: {
  activePointId: string | null;
}) {
  const { brief, dispatch } = useBrief();
  const { show } = useToast();
  const [view, setView] = useState<ViewMode>("brief");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const rowRefs = useRef<Map<string, HTMLLIElement>>(new Map());

  useEffect(() => {
    if (!activePointId) return;
    const el = rowRefs.current.get(activePointId);
    if (!el) return;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({
      block: "nearest",
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [activePointId]);

  const startEditing = (pointId: string, currentText: string) => {
    setEditingId(pointId);
    setDraftText(currentText);
  };

  const commitEdit = (pointId: string) => {
    const trimmed = draftText.trim();
    if (trimmed) {
      dispatch({ type: "EDIT_POINT", pointId, text: trimmed });
    }
    setEditingId(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const onEditKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    pointId: string
  ) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commitEdit(pointId);
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancelEdit();
    }
  };

  const copyText = async (text: string, successMessage: string) => {
    try {
      await navigator.clipboard.writeText(text);
      show(successMessage);
    } catch {
      show("Copy failed — select the text manually");
    }
  };

  const checklistItems = buildChecklist(brief);

  return (
    <section aria-labelledby="brief-editor-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="brief-editor-heading"
          className="font-heading text-lg font-semibold text-ink"
        >
          Brief
        </h2>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant={view === "brief" ? "primary" : "secondary"}
            aria-pressed={view === "brief"}
            onClick={() => setView("brief")}
          >
            Brief
          </Button>
          <Button
            type="button"
            variant={view === "checklist" ? "primary" : "secondary"}
            aria-pressed={view === "checklist"}
            onClick={() => setView("checklist")}
          >
            Checklist
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <ClarityBar value={brief.clarity} />
      </Card>

      {view === "brief" ? (
        <ul className="flex flex-col gap-3">
          {brief.points.map((point) => {
            const isActive = point.id === activePointId;
            const isEditing = point.id === editingId;
            return (
              <li
                key={point.id}
                ref={(el) => {
                  if (el) rowRefs.current.set(point.id, el);
                  else rowRefs.current.delete(point.id);
                }}
                className={`rounded-lg border border-line bg-surface p-4 transition-shadow duration-200 motion-reduce:transition-none ${
                  isActive ? "ring-2 ring-accent" : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-ink">
                      {point.id}
                    </span>
                    <StatusChip status={point.status} pulseKey={point.status} />
                    <span className="rounded-full border border-line bg-paper px-2 py-0.5 font-sans text-xs text-muted">
                      {point.kind}
                    </span>
                    <span className="rounded-full border border-line bg-paper px-2 py-0.5 font-sans text-xs text-muted">
                      {point.priority}
                    </span>
                  </div>
                  {!isEditing && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => startEditing(point.id, point.text)}
                    >
                      Edit
                    </Button>
                  )}
                </div>

                <div className="mt-2">
                  {isEditing ? (
                    <input
                      type="text"
                      aria-label={`Edit ${point.id}`}
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      onBlur={() => commitEdit(point.id)}
                      onKeyDown={(e) => onEditKeyDown(e, point.id)}
                      autoFocus
                      className="min-h-[44px] w-full rounded-md border border-line bg-paper px-3 font-sans text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    />
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-sans text-sm text-ink">{point.text}</p>
                      {point.status !== "confirmed" && (
                        <span className="rounded-full bg-unclear-bg px-2 py-0.5 font-sans text-xs font-medium text-unclear-fg">
                          To be confirmed
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {point.status === "confirmed" && point.evidence?.quote && (
                  <p className="mt-2 rounded bg-paper px-2.5 py-1.5 font-mono text-xs text-muted">
                    &ldquo;{point.evidence.quote}&rdquo;
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <Card className="p-4">
          <ul className="flex flex-col gap-2">
            {checklistItems.map((item) => {
              const checked = Boolean(checkedIds[item.pointId]);
              return (
                <li key={item.pointId}>
                  <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 font-sans text-sm text-ink">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setCheckedIds((prev) => ({
                          ...prev,
                          [item.pointId]: e.target.checked,
                        }))
                      }
                      className="h-5 w-5 shrink-0 rounded border-line accent-accent"
                    />
                    <span className={checked ? "line-through text-muted" : ""}>
                      {item.text}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <Card className="p-4">
        <h3 className="font-heading text-sm font-semibold text-ink">
          Client questions
        </h3>
        {brief.clientQuestions.length === 0 ? (
          <p className="mt-2 font-sans text-sm text-muted">
            No questions for the client yet.
          </p>
        ) : (
          <ol className="mt-2 list-decimal space-y-1 pl-5 font-sans text-sm text-ink">
            {brief.clientQuestions.map((cq, idx) => (
              <li key={`${cq}-${idx}`}>{cq}</li>
            ))}
          </ol>
        )}
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => void copyText(briefToMarkdown(brief), "Brief copied")}
        >
          Copy brief
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() =>
            void copyText(checklistToMarkdown(brief), "Checklist copied")
          }
        >
          Copy checklist
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() =>
            void copyText(
              clientQuestionsToText(brief),
              "Client questions copied"
            )
          }
        >
          Copy client questions
        </Button>
      </div>
    </section>
  );
}
