"use client";

import { useEffect } from "react";
import { beforeSendScrubber } from "@/lib/sentry";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
    if (!dsn) return;
    // Prepare scrubbed payload (never includes request text or answers).
    const _scrubbed = beforeSendScrubber({
      message: error.message,
      extra: { digest: error.digest },
    });
    void _scrubbed;
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-foreground">
        <h2 className="text-xl font-bold">Something went wrong</h2>
        <p className="text-sm text-muted-foreground">
          An unexpected error occurred. Your local brief data is safe.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-md border border-border bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
