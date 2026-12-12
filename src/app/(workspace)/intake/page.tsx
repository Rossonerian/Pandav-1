"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { SAMPLE_BRIEF, useBrief, useBriefs } from "@/engine/store/BriefProvider";
import { ExtractResponseSchema } from "@/engine/api";
import { tryApplyAction } from "@/engine/reducer";
import type { Brief, Point } from "@/engine/types";
import { Card } from "@/components/ui/card";
import { ErrorState, type ApiErrorCode } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/Toast";
import { GlassButton } from "@/components/glass/GlassButton";
import { UnderConstruction } from "@/components/wip/UnderConstruction";
import { PageHeader } from "../_components/PageHeader";

/** Below this many characters the request is too thin to analyse. */
const MIN_LENGTH = 20;
const MAX_LENGTH = 8000;

const FIELDS = [
  { key: "who", label: "Who", placeholder: "e.g. Rosie, owner of Rosie's Bakery" },
  { key: "action", label: "Can do / wants", placeholder: "e.g. A website with online ordering" },
  { key: "byWhen", label: "By when", placeholder: "e.g. Before the spring launch" },
] as const;

type Intake = Brief["intake"];

type ExtractError = {
  code: ApiErrorCode;
  message?: string;
};

export default function IntakePage() {
  const { brief, dispatch, hydrated } = useBrief();
  const { activeId, createBrief } = useBriefs();
  const { show } = useToast();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<ExtractError | null>(null);
  const [lastSubmission, setLastSubmission] = useState<{ request: string; intake: Intake } | null>(
    null
  );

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

  const runExtract = async (request: string, intake: Intake) => {
    setExtracting(true);
    setExtractError(null);
    setLastSubmission({ request, intake });

    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request, intake }),
      });

      const data = (await res.json().catch(() => null)) as
        | { points?: Point[]; error?: { code?: ApiErrorCode; message?: string } }
        | null;

      if (!res.ok || !data || !Array.isArray(data.points)) {
        const code: ApiErrorCode =
          data?.error?.code ??
          (res.status === 429
            ? "RATE_LIMITED"
            : res.status === 504
              ? "AI_TIMEOUT"
              : res.status === 422
                ? "AI_INVALID"
                : res.status === 400
                  ? "BAD_INPUT"
                  : "INTERNAL");
        setExtractError({
          code,
          message: data?.error?.message,
        });
        return;
      }

      const parsed = ExtractResponseSchema.safeParse(data);
      if (!parsed.success) {
        setExtractError({ code: "AI_INVALID" });
        return;
      }
      const action = {
        type: "LOAD_EXTRACTION" as const,
        base: activeId ? brief : undefined,
        request,
        intake,
        points: parsed.data.points,
      };
      if (!tryApplyAction(brief, action).ok) {
        setExtractError({ code: "AI_INVALID", message: "Some points refer to missing or conflicting requirements." });
        return;
      }
      dispatch(action);
      setEditing(false);
      show(`Extracted ${data.points.length} points`);
      router.push("/review");
    } catch {
      setExtractError({
        code: "INTERNAL",
        message: "Network error while contacting /api/extract. Your text is safe — try again.",
      });
    } finally {
      setExtracting(false);
    }
  };

  if (extracting) {
    return (
      <section className="space-y-6 sm:space-y-8" aria-busy="true">
        <PageHeader
          step={1}
          title="Intake"
          description="Extracting requirements and verifying quotes against the request..."
        />
        <span className="sr-only" role="status">
          Extracting requirements from your request
        </span>
        <Card className="space-y-4 rounded-xl p-6">
          <Skeleton aria-hidden="true" className="h-6 w-48" />
          <Skeleton aria-hidden="true" className="h-28 w-full" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton aria-hidden="true" className="h-20 w-full" />
            <Skeleton aria-hidden="true" className="h-20 w-full" />
          </div>
        </Card>
      </section>
    );
  }

  if (!hasRequest || editing) {
    return (
      <section className="space-y-6 sm:space-y-8">
        <PageHeader
          step={1}
          title="Intake"
          description={
            editing
              ? "Edit the client's request and the details around it."
              : "Paste what the client sent. We will extract and verify the requirements."
          }
        />

        {extractError ? (
          <ErrorState
            code={extractError.code}
            message={extractError.message}
            onRetry={
              lastSubmission
                ? () => void runExtract(lastSubmission.request, lastSubmission.intake)
                : undefined
            }
          />
        ) : null}

        <Tabs defaultValue="paste" className="space-y-4">
          <TabsList className="h-auto flex-wrap gap-1 p-1">
            <TabsTrigger value="paste" className="min-h-11 px-4">
              Paste text
            </TabsTrigger>
            <TabsTrigger value="import" className="min-h-11 px-4">
              Voice note or chat export
            </TabsTrigger>
          </TabsList>

          <TabsContent value="paste">
            <RequestForm
              key={editing ? "edit" : "new"}
              initialRequest={lastSubmission?.request ?? brief.request}
              initialIntake={lastSubmission?.intake ?? brief.intake}
              editing={editing}
              onSubmit={(reqText, intakeData) => void runExtract(reqText, intakeData)}
              onSample={loadSample}
              onCancel={() => setEditing(false)}
            />
          </TabsContent>

          <TabsContent value="import">
            <UnderConstruction
              feature="intake-import"
              onTry={async () => {
                try {
                  const res = await fetch("/api/intake/import", { method: "POST" });
                  const payload = (await res.json().catch(() => null)) as {
                    message?: string;
                  } | null;
                  show(
                    payload?.message ?? "Voice & chat intake import is planned for Round 3."
                  );
                } catch {
                  show("Voice & chat intake import is planned for Round 3.");
                }
              }}
            />
          </TabsContent>
        </Tabs>
      </section>
    );
  }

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

      {extractError ? (
        <ErrorState
          code={extractError.code}
          message={extractError.message}
          onRetry={() => void runExtract(brief.request, brief.intake)}
        />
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
  const tooLong = request.length > MAX_LENGTH;
  const canSubmit = trimmed >= MIN_LENGTH && !tooLong;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    onSubmit(request, {
      who: intake.who.trim(),
      action: intake.action.trim(),
      byWhen: intake.byWhen.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
      <Card
        role="note"
        className="flex-row items-start gap-3 rounded-xl border border-border bg-secondary p-4 text-secondary-foreground"
      >
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
        <p className="font-sans text-sm leading-relaxed">
          <strong className="font-semibold text-foreground">Privacy notice:</strong> Remove
          personal data (names, phone numbers, emails, addresses) before pasting. Requests stay in
          this browser and are never logged or stored on a server.
        </p>
      </Card>

      <Card className="gap-3 rounded-xl p-6">
        <label htmlFor="intake-request" className="font-sub text-lg text-foreground">
          Paste the client&apos;s request
        </label>
        <Textarea
          id="intake-request"
          value={request}
          onChange={(e) => setRequest(e.target.value)}
          aria-describedby="intake-request-help"
          aria-invalid={tooLong}
          placeholder="Paste the email or message exactly as the client wrote it."
          className="min-h-48 max-h-[60vh] overflow-y-auto leading-[26px]"
        />
        <div
          id="intake-request-help"
          className="flex flex-wrap items-center justify-between gap-2 font-sans text-sm text-muted-foreground"
        >
          <span>
            {tooLong
              ? `Request exceeds the ${MAX_LENGTH.toLocaleString()} character limit.`
              : tooShort
                ? `Add a little more detail (at least ${MIN_LENGTH} characters).`
                : "The more of the original wording you keep, the better the evidence."}
          </span>
          <span
            className={`tabular-nums ${tooLong ? "font-semibold text-missing-fg" : ""}`}
          >
            {request.length.toLocaleString()} / {MAX_LENGTH.toLocaleString()} characters
          </span>
        </div>
      </Card>

      <Card className="gap-4 rounded-xl p-6">
        <h2 className="font-sub text-lg text-foreground">
          One-line intake <span className="font-sans text-sm text-muted-foreground">(optional)</span>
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
          {editing ? "Re-extract & review" : "Review request"}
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
