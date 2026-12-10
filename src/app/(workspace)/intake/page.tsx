"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Info } from "lucide-react";
import { SAMPLE_BRIEF, useBrief, useBriefs } from "@/engine/store/BriefProvider";
import type { Brief } from "@/engine/types";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { GlassButton } from "@/components/glass/GlassButton";
import { PageHeader } from "../_components/PageHeader";

/** Below this many characters the request is too thin to analyse. */
const MIN_LENGTH = 20;

const FIELDS = [
  { key: "who", label: "Who", placeholder: "e.g. Rosie, owner of Rosie's Bakery" },
  { key: "action", label: "What they want", placeholder: "e.g. A website with online ordering" },
  { key: "byWhen", label: "By when", placeholder: "e.g. Before the spring launch" },
] as const;

type Intake = Brief["intake"];

export default function IntakePage() {
  const { brief, dispatch, hydrated } = useBrief();
  const { activeId, createBrief } = useBriefs();
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  if (!hydrated) {
    return (
      <section className="space-y-6 sm:space-y-8" aria-busy="true">
        <span className="sr-only" role="status">
          Loading your brief
        </span>
        <Skeleton aria-hidden="true" className="h-16 w-full max-w-md" />
        <Skeleton aria-hidden="true" className="h-56 w-full" />
        <Skeleton aria-hidden="true" className="h-32 w-full" />
      </section>
    );
  }

  const hasRequest = brief.request.trim().length > 0;

  // The sample brief replaces an empty open brief, or opens as a new one.
  const loadSample = () => {
    if (activeId) dispatch({ type: "LOAD", brief: SAMPLE_BRIEF });
    else createBrief(SAMPLE_BRIEF);
    router.push("/review");
  };

  // There is no local extraction in the engine and no /api/extract route yet, so
  // analysing only saves the request and intake; it never invents requirements.
  const saveRequest = (request: string, intake: Intake) => {
    dispatch({ type: "LOAD", brief: { ...brief, request, intake } });
    setEditing(false);
  };

  if (!hasRequest || editing) {
    return (
      <section className="space-y-6 sm:space-y-8">
        <PageHeader
          step={1}
          title="Intake"
          description={
            editing
              ? "Edit the client's request and the details around it."
              : "Paste what the client sent. We will find the requirements in it."
          }
        />
        <RequestForm
          key={editing ? "edit" : "new"}
          initialRequest={brief.request}
          initialIntake={brief.intake}
          editing={editing}
          onSubmit={saveRequest}
          onSample={loadSample}
          onCancel={() => setEditing(false)}
        />
      </section>
    );
  }

  const noPoints = brief.points.length === 0;

  return (
    <section className="space-y-6 sm:space-y-8">
      <PageHeader
        step={1}
        title="Intake"
        description="The client's request, kept in this browser."
        action={
          <>
            <GlassButton variant="glass" onClick={() => setEditing(true)}>
              Edit request
            </GlassButton>
            <GlassButton variant="primary" href="/review">
              Review requirements
            </GlassButton>
          </>
        }
      />

      {noPoints ? (
        <Card
          role="status"
          className="flex-row items-start gap-3 rounded-xl border border-border bg-secondary p-4 text-secondary-foreground"
        >
          <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <div className="space-y-3">
            <p className="font-sans text-base">
              Automatic analysis isn&apos;t connected yet. Try the sample request to see the full flow.
            </p>
            <GlassButton variant="glass" onClick={loadSample}>
              Use the sample request
            </GlassButton>
          </div>
        </Card>
      ) : null}

      <Card className="gap-3 rounded-xl p-6">
        <h2 className="font-sub text-lg text-foreground">Client request</h2>
        <p className="whitespace-pre-wrap font-sans text-base leading-[26px] text-foreground">
          {brief.request}
        </p>
      </Card>

      <div className="space-y-2">
        <h2 className="px-1 font-sub text-lg text-foreground">Intake details</h2>
        <dl className="stroke-card divide-y divide-border overflow-hidden rounded-xl">
          {FIELDS.map((field) => {
            const value = brief.intake[field.key].trim();
            return (
              <div
                key={field.key}
                className="flex min-h-11 items-center justify-between gap-4 px-4 py-3"
              >
                <dt className="font-sans text-base text-foreground">{field.label}</dt>
                <dd className="min-w-0 break-words text-right font-sans text-base text-muted-foreground">
                  {value || "Not set"}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}

function RequestForm({
  initialRequest,
  initialIntake,
  editing,
  onSubmit,
  onSample,
  onCancel,
}: {
  initialRequest: string;
  initialIntake: Intake;
  editing: boolean;
  onSubmit: (request: string, intake: Intake) => void;
  onSample: () => void;
  onCancel: () => void;
}) {
  const [request, setRequest] = useState(initialRequest);
  const [intake, setIntake] = useState<Intake>(initialIntake);
  const trimmed = request.trim().length;
  const tooShort = trimmed > 0 && trimmed < MIN_LENGTH;
  const canSubmit = trimmed >= MIN_LENGTH;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    onSubmit(request.trim(), {
      who: intake.who.trim(),
      action: intake.action.trim(),
      byWhen: intake.byWhen.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
      <Card className="gap-3 rounded-xl p-6">
        <label htmlFor="intake-request" className="font-sub text-lg text-foreground">
          Paste the client&apos;s request
        </label>
        <Textarea
          id="intake-request"
          value={request}
          onChange={(e) => setRequest(e.target.value)}
          aria-describedby="intake-request-help"
          placeholder="Paste the email or message exactly as the client wrote it."
          className="min-h-48 max-h-[60vh] overflow-y-auto leading-[26px]"
        />
        <div
          id="intake-request-help"
          className="flex flex-wrap items-center justify-between gap-2 font-sans text-sm text-muted-foreground"
        >
          <span>
            {tooShort
              ? `Add a little more detail (at least ${MIN_LENGTH} characters).`
              : "The more of the original wording you keep, the better the evidence."}
          </span>
          <span className="tabular-nums">{request.length} characters</span>
        </div>
      </Card>

      <Card className="gap-4 rounded-xl p-6">
        <h2 className="font-sub text-lg text-foreground">
          Details <span className="font-sans text-sm text-muted-foreground">(optional)</span>
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {FIELDS.map((field) => (
            <div key={field.key} className="flex flex-col gap-2">
              <label
                htmlFor={`intake-${field.key}`}
                className="font-sans text-sm font-medium text-foreground"
              >
                {field.label}
              </label>
              <Input
                id={`intake-${field.key}`}
                type="text"
                value={intake[field.key]}
                onChange={(e) => setIntake((prev) => ({ ...prev, [field.key]: e.target.value }))}
                placeholder={field.placeholder}
                className="h-11 text-base"
              />
            </div>
          ))}
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <GlassButton type="submit" variant="primary" disabled={!canSubmit}>
          {editing ? "Save changes" : "Analyse request"}
        </GlassButton>
        {editing ? (
          <GlassButton variant="glass" onClick={onCancel}>
            Cancel
          </GlassButton>
        ) : (
          <GlassButton variant="glass" onClick={onSample}>
            Use the sample request
          </GlassButton>
        )}
      </div>
    </form>
  );
}
