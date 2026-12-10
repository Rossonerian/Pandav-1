"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import { useBrief } from "@/engine/store/BriefProvider";
import { ClarityBar } from "@/components/feedback/ClarityBar";
import { Button } from "@/components/ui/Button";

const STEPS = [
  { label: "Intake", href: "/intake" },
  { label: "Review", href: "/review" },
  { label: "Interview", href: "/interview" },
  { label: "Read-back", href: "/readback" },
  { label: "Team", href: "/team" },
  { label: "Hand-off", href: "/interview#handoff" },
] as const;

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function getServerHash() {
  return "";
}

export function AppShell({ children }: { children: ReactNode }) {
  const { brief, clearEverything } = useBrief();
  const pathname = usePathname();
  // Re-read on every render; pathname changes (client navigation) re-render this shell.
  const hash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash,
    getServerHash
  );

  const projectName = brief.intake.who.trim() || "Untitled request";

  const isActive = (href: string) => {
    const [path, fragment] = href.split("#");
    if (pathname !== path) return false;
    if (fragment) return hash === `#${fragment}`;
    // Plain /interview is the Interview step, not Hand-off.
    return !(path === "/interview" && hash === "#handoff");
  };

  const onClear = () => {
    if (
      window.confirm(
        "Clear everything? This removes the brief and all answers saved in this browser."
      )
    ) {
      clearEverything();
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-ink focus:outline-2 focus:outline-accent"
      >
        Skip to content
      </a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 flex-col">
            <span className="font-heading text-lg font-semibold text-ink">
              BriefReady
            </span>
            <span className="truncate font-sans text-sm text-muted">
              {projectName}
            </span>
          </div>
          <ClarityBar compact value={brief.clarity} />
          <Button variant="secondary" onClick={onClear} className="self-start md:self-auto">
            Clear everything
          </Button>
        </div>
        <nav aria-label="Workflow" className="mx-auto max-w-6xl px-4 pb-3">
          <ol className="flex flex-wrap gap-2">
            {STEPS.map((step) => {
              const active = isActive(step.href);
              return (
                <li key={step.href}>
                  <Link
                    href={step.href}
                    aria-current={active ? "step" : undefined}
                    className={`inline-flex min-h-[44px] items-center rounded-md border px-3 font-sans text-sm transition duration-200 ease-out motion-reduce:transition-none active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      active
                        ? "border-accent bg-accent text-surface font-medium"
                        : "border-line bg-surface text-ink hover:bg-paper"
                    }`}
                  >
                    {step.label}
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-6">
        {children}
      </main>
    </div>
  );
}
