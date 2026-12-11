"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BUDDY_ALLOWED_ROUTES, type BuddyRoute } from "./rules";
import { useAdvisorBuddy, type UseAdvisorBuddyOptions } from "./useAdvisorBuddy";

function isSafeInternalHref(href: string | undefined): href is string {
  return Boolean(href && href.startsWith("/") && !href.startsWith("//"));
}

export function AdvisorBuddy({ pathname, now }: UseAdvisorBuddyOptions = {}) {
  const routePathname = usePathname();
  const resolvedPathname = pathname ?? routePathname ?? "";
  const { tip, hydrated, dismissTip, snooze, toggleMute } = useAdvisorBuddy({
    pathname: resolvedPathname,
    now,
  });

  if (
    !hydrated ||
    !BUDDY_ALLOWED_ROUTES.includes(resolvedPathname as BuddyRoute) ||
    !tip
  ) {
    return null;
  }

  return (
    <aside
      data-advisor-buddy=""
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-4 left-4 right-4 z-30 sm:left-auto sm:w-80 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-lg transition-opacity duration-200 motion-reduce:transition-none"
    >
      <div className="space-y-2">
        <p className="text-sm font-semibold leading-snug">{tip.title}</p>
        <p className="text-sm text-muted-foreground leading-relaxed">{tip.body}</p>
        {tip.ctaLabel && isSafeInternalHref(tip.ctaHref) ? (
          <div className="pt-1">
            <Link
              href={tip.ctaHref}
              className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4 hover:opacity-80"
            >
              {tip.ctaLabel}
            </Link>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => dismissTip(tip.id)}
            className="inline-flex min-h-11 items-center rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted"
          >
            Dismiss
          </button>
          <button
            type="button"
            onClick={() => snooze(3_600_000)}
            className="inline-flex min-h-11 items-center rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted"
          >
            Snooze 1h
          </button>
          <button
            type="button"
            onClick={toggleMute}
            className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Mute buddy
          </button>
        </div>
      </div>
    </aside>
  );
}
