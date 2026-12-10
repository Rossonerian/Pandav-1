"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  diffBriefs,
  followUpDepth,
  nextPoint,
  reducer,
  shouldStopInterview,
  type QuestionType,
} from "@/engine";
import { useBrief } from "@/engine/store/BriefProvider";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { STATUS_LABEL, StatusChip } from "@/components/feedback/StatusChip";

const QUESTION_TYPE_LABEL: Record<QuestionType, string> = {
  pin_down: "Pin down",
  cut: "Keep or cut",
  lock_or_flex: "Lock or flex",
  done: "Done",
  follow_up: "Follow-up",
};

type QuestionResponse =
  | {
      text: string;
      why: string;
      quickReplies: string[];
      type: QuestionType;
    }
  | {
      error: { code: string; message: string };
    };

type FollowUpResponse = {
  followUp: null | {
    text: string;
    why: string;
    quickReplies: string[];
  };
};

export function InterviewThread({
  onActivePointChange,
}: {
  onActivePointChange: (pointId: string | null) => void;
}) {
  const { brief, dispatch, skippedIds, skip } = useBrief();
  const [answerText, setAnswerText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [error, setError] = useState<{ code: string; message: string } | null>(
    null
  );
  const [changeLine, setChangeLine] = useState<string | null>(null);
  const [stopped, setStopped] = useState(false);
  const [keepRefining, setKeepRefining] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const abortRef = useRef<AbortController | null>(null);

  const currentQuestion =
    brief.questions.find((q) => q.askedTo === "me" && !q.answer) ?? null;

  const autoStopped = !keepRefining && shouldStopInterview(brief);
  const candidatePoint = currentQuestion
    ? null
    : nextPoint(brief, skippedIds);
  const isStopped =
    stopped || autoStopped || (!currentQuestion && !candidatePoint);

  useEffect(() => {
    onActivePointChange(currentQuestion?.pointId ?? null);
  }, [currentQuestion?.pointId, onActivePointChange]);

  useEffect(() => {
    if (currentQuestion || stopped || autoStopped || !candidatePoint) {
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 30000);

    setLoadingQuestion(true);
    setError(null);

    const answered = brief.questions.filter((q) => Boolean(q.answer));

    fetch("/api/question", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        point: candidatePoint,
        context: {
          request: brief.request,
          answered,
        },
      }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as
          | QuestionResponse
          | null;
        if (!res.ok || !data || "error" in data) {
          const code =
            data && "error" in data ? data.error.code : `HTTP_${res.status}`;
          const message =
            data && "error" in data
              ? data.error.message
              : "Failed to load question.";
          setError({ code, message });
          return;
        }
        dispatch({
          type: "ADD_QUESTION",
          question: {
            id: `Q${brief.questions.length + 1}`,
            pointId: candidatePoint.id,
            type: data.type,
            text: data.text,
            why: data.why,
            quickReplies: data.quickReplies,
            askedTo: "me",
          },
        });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted && !timedOut) return;
        const code = timedOut
          ? "AI_TIMEOUT"
          : err instanceof Error
            ? err.name
            : "NETWORK_ERROR";
        setError({
          code,
          message: "Could not reach the question service.",
        });
      })
      .finally(() => {
        clearTimeout(timeoutId);
        if (abortRef.current === controller) {
          setLoadingQuestion(false);
        }
      });

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [
    currentQuestion,
    stopped,
    autoStopped,
    candidatePoint,
    brief.request,
    brief.questions,
    dispatch,
    retryCount,
  ]);

  const submitAnswer = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!currentQuestion || submitting || !trimmed) return;

      setSubmitting(true);
      const before = brief;
      const at = new Date().toISOString();
      const action = {
        type: "ANSWER_QUESTION" as const,
        questionId: currentQuestion.id,
        answer: trimmed,
        at,
      };

      dispatch(action);
      const after = reducer(before, action);
      const diff = diffBriefs(before, after, currentQuestion.pointId);

      if (diff.changed) {
        setChangeLine(
          `${diff.pointId} ${STATUS_LABEL[diff.statusBefore]} → ${STATUS_LABEL[diff.statusAfter]} · Clarity ${Math.round(diff.clarityBefore * 100)}% → ${Math.round(diff.clarityAfter * 100)}%`
        );
      } else {
        setChangeLine("Noted, nothing changed.");
      }
      setAnswerText("");

      try {
        const res = await fetch("/api/followup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: currentQuestion,
            answer: trimmed,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as FollowUpResponse;
          if (
            data.followUp &&
            followUpDepth(after.questions, currentQuestion.pointId) < 2
          ) {
            dispatch({
              type: "ADD_QUESTION",
              question: {
                id: `Q${after.questions.length + 1}`,
                pointId: currentQuestion.pointId,
                type: "follow_up",
                text: data.followUp.text,
                why: data.followUp.why,
                quickReplies: data.followUp.quickReplies,
                askedTo: "me",
              },
            });
          }
        }
      } catch {
        // Follow-up errors are ignored silently; answer is already saved.
      } finally {
        setSubmitting(false);
      }
    },
    [currentQuestion, submitting, brief, dispatch]
  );

  const handleAskClient = useCallback(() => {
    if (!currentQuestion || submitting) return;
    dispatch({ type: "ASK_CLIENT", questionId: currentQuestion.id });
    setChangeLine(
      `${currentQuestion.pointId} moved to On hold and added to the client list.`
    );
  }, [currentQuestion, submitting, dispatch]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey && event.code === "KeyA" && currentQuestion && !isStopped) {
        event.preventDefault();
        handleAskClient();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentQuestion, isStopped, handleAskClient]);

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitAnswer(answerText);
  };

  const earlierQuestions = brief.questions.filter(
    (q) =>
      q.id !== currentQuestion?.id &&
      (Boolean(q.answer) || q.askedTo === "client")
  );

  const currentPoint = currentQuestion
    ? brief.points.find((p) => p.id === currentQuestion.pointId) ?? null
    : null;

  const counts = {
    confirmed: brief.points.filter((p) => p.status === "confirmed").length,
    unclear: brief.points.filter((p) => p.status === "unclear").length,
    missing: brief.points.filter((p) => p.status === "missing").length,
    on_hold: brief.points.filter((p) => p.status === "on_hold").length,
  };

  return (
    <section aria-labelledby="interview-thread-heading" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2
          id="interview-thread-heading"
          className="font-heading text-lg font-semibold text-ink"
        >
          Interview
        </h2>
        {!isStopped && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStopped(true)}
          >
            Stop interview
          </Button>
        )}
      </div>

      {earlierQuestions.length > 0 && (
        <details className="rounded-lg border border-line bg-surface p-3">
          <summary className="cursor-pointer font-sans text-sm font-medium text-ink">
            Earlier questions ({earlierQuestions.length})
          </summary>
          <ul className="mt-3 flex flex-col gap-3 border-t border-line pt-3">
            {earlierQuestions.map((q) => (
              <li key={q.id} className="text-sm">
                <p className="font-medium text-ink">{q.text}</p>
                <p className="mt-1 text-muted">
                  {q.askedTo === "client"
                    ? "Asked the client"
                    : q.answer}
                </p>
              </li>
            ))}
          </ul>
        </details>
      )}

      {changeLine && (
        <p
          aria-live="polite"
          className="rounded-md border border-line bg-paper px-3 py-2 font-sans text-sm text-ink"
        >
          {changeLine}
        </p>
      )}

      {isStopped ? (
        <Card className="p-5">
          <h3 className="font-heading text-base font-semibold text-ink">
            {stopped ? "Interview stopped" : "Brief is ready"}
          </h3>
          <p className="mt-1 font-sans text-sm text-muted">
            Clarity {Math.round(brief.clarity * 100)}%
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <div className="rounded-md bg-confirmed-bg px-3 py-2 text-confirmed-fg">
              <dt className="text-xs">Confirmed</dt>
              <dd className="font-semibold">{counts.confirmed}</dd>
            </div>
            <div className="rounded-md bg-unclear-bg px-3 py-2 text-unclear-fg">
              <dt className="text-xs">Unclear</dt>
              <dd className="font-semibold">{counts.unclear}</dd>
            </div>
            <div className="rounded-md bg-missing-bg px-3 py-2 text-missing-fg">
              <dt className="text-xs">Missing</dt>
              <dd className="font-semibold">{counts.missing}</dd>
            </div>
            <div className="rounded-md border border-line bg-paper px-3 py-2 text-muted">
              <dt className="text-xs">On hold</dt>
              <dd className="font-semibold">{counts.on_hold}</dd>
            </div>
          </dl>

          {brief.clientQuestions.length > 0 && (
            <div className="mt-4">
              <h4 className="font-sans text-sm font-medium text-ink">
                Client questions
              </h4>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                {brief.clientQuestions.map((cq, idx) => (
                  <li key={`${cq}-${idx}`}>{cq}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/readback" className={buttonStyles("primary")}>
              Continue to read-back
            </Link>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setStopped(false);
                setKeepRefining(true);
              }}
            >
              Keep refining
            </Button>
          </div>
        </Card>
      ) : error ? (
        <Card role="alert" className="p-5">
          <p className="font-sans text-sm text-missing-fg">
            The question couldn&apos;t load ({error.code}).
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                setError(null);
                setRetryCount((n) => n + 1);
              }}
            >
              Retry
            </Button>
            {candidatePoint && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setError(null);
                  skip(candidatePoint.id);
                }}
              >
                Skip this question
              </Button>
            )}
          </div>
        </Card>
      ) : loadingQuestion && !currentQuestion ? (
        <Card className="p-5">
          <p className="font-sans text-sm text-muted">Loading next question…</p>
        </Card>
      ) : currentQuestion ? (
        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex min-h-[28px] items-center rounded-full border border-line bg-paper px-2.5 py-1 font-sans text-xs font-medium text-ink">
              {QUESTION_TYPE_LABEL[currentQuestion.type]}
            </span>
            {currentPoint && (
              <StatusChip
                status={currentPoint.status}
                pulseKey={currentPoint.status}
              />
            )}
          </div>

          <h3 className="mt-3 font-heading text-base font-semibold text-ink">
            {currentQuestion.text}
          </h3>
          <p className="mt-2 font-sans text-sm text-muted">
            Why I&apos;m asking: {currentQuestion.why}
          </p>

          {currentQuestion.quickReplies.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {currentQuestion.quickReplies.map((reply) => (
                <Button
                  key={reply}
                  type="button"
                  variant="secondary"
                  disabled={submitting}
                  onClick={() => void submitAnswer(reply)}
                >
                  {reply}
                </Button>
              ))}
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="mt-4 flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 font-sans text-sm font-medium text-ink">
              Your answer
              <input
                type="text"
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                disabled={submitting}
                placeholder="Type your answer and press Enter"
                className="min-h-[44px] rounded-md border border-line bg-paper px-3 font-sans text-sm text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="submit"
                variant="primary"
                disabled={submitting || !answerText.trim()}
              >
                {submitting ? "Saving…" : "Submit answer"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={submitting}
                aria-keyshortcuts="Alt+A"
                onClick={handleAskClient}
              >
                Ask the client
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={submitting}
                onClick={() => skip(currentQuestion.pointId)}
              >
                Skip this question
              </Button>
            </div>
          </form>
        </Card>
      ) : null}
    </section>
  );
}
