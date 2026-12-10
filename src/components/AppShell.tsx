"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Check, MoreHorizontal } from "lucide-react";
import { useBrief } from "@/engine/store/BriefProvider";
import { useDemoIdentity, signOutDemo } from "@/lib/demoAuth";
import { ClarityBar } from "@/components/feedback/ClarityBar";
import { GlassButton } from "@/components/glass/GlassButton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const STEPS = [
  { label: "Intake", href: "/intake" },
  { label: "Review", href: "/review" },
  { label: "Interview", href: "/interview" },
  { label: "Read-back", href: "/readback" },
  { label: "Team", href: "/team" },
] as const;

const HANDOFF = { label: "Hand-off", href: "/interview#handoff" } as const;

const SEGMENTS: ReadonlyArray<{ label: string; href: string }> = [...STEPS, HANDOFF];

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
  const router = useRouter();
  const identity = useDemoIdentity();
  const [clearOpen, setClearOpen] = useState(false);
  // Re-read on every render; pathname changes (client navigation) re-render this shell.
  const hash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash,
    getServerHash
  );

  const stepsRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    stepsRef.current
      ?.querySelector('[aria-current="step"]')
      ?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [pathname, hash]);

  // Landing and sign-in render without the workflow shell.
  if (pathname === "/" || pathname?.startsWith("/signin")) {
    return <>{children}</>;
  }

  const projectName = brief.intake.who.trim() || "Untitled request";

  const isActive = (href: string) => {
    const [path, fragment] = href.split("#");
    if (pathname !== path) return false;
    if (fragment) return hash === `#${fragment}`;
    // Plain /interview is the Interview step, not Hand-off.
    return !(path === "/interview" && hash === "#handoff");
  };

  // Segments before the current one count as done.
  const activeIndex = SEGMENTS.findIndex((segment) => isActive(segment.href));

  const onConfirmClear = () => {
    clearEverything();
    setClearOpen(false);
  };

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:text-foreground focus:outline-2 focus:outline-ring"
      >
        Skip to content
      </a>
      <header className="glass sticky top-0 z-40 border-b border-foreground/15">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-3 px-4">
          <span className="shrink-0 font-display text-lg font-bold text-foreground">
            BriefReady
          </span>
          <span className="hidden min-w-0 flex-1 truncate font-sub text-base text-muted-foreground sm:block">
            {projectName}
          </span>
          <div className="ml-auto min-w-0 shrink-0 sm:ml-0">
            <ClarityBar compact value={brief.clarity} />
          </div>
          {identity ? (
            <div className="flex shrink-0 items-center gap-2">
              <Avatar size="sm">
                <AvatarFallback className="bg-secondary font-sub text-xs font-bold text-secondary-foreground">
                  {identity.initials}
                </AvatarFallback>
              </Avatar>
              <span className="sr-only">{identity.name}</span>
              <GlassButton
                variant="glass"
                onClick={() => {
                  signOutDemo();
                  router.push("/");
                }}
              >
                Sign out
              </GlassButton>
            </div>
          ) : (
            <GlassButton variant="glass" href="/signin">
              Sign in
            </GlassButton>
          )}
          <GlassButton
            variant="square"
            aria-label="Clear saved brief"
            aria-haspopup="dialog"
            onClick={() => setClearOpen(true)}
          >
            <MoreHorizontal aria-hidden="true" />
          </GlassButton>
        </div>
      </header>
      <nav aria-label="Workflow" className="mx-auto max-w-[1440px] px-4 pt-2">
        <ol ref={stepsRef} className="flex h-12 snap-x items-center gap-1 overflow-x-auto rounded-full bg-secondary p-1 [scrollbar-width:none] max-sm:[mask-image:linear-gradient(to_right,black_85%,transparent)] lg:mx-auto lg:w-max lg:justify-center [&::-webkit-scrollbar]:hidden">
          {SEGMENTS.map((segment, index) => {
            const active = index === activeIndex;
            const done = activeIndex !== -1 && index < activeIndex;
            return (
              <li key={segment.href} className="flex shrink-0 snap-start">
                <Link
                  href={segment.href}
                  aria-current={active ? "step" : undefined}
                  className={`inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-4 font-sans text-sm transition duration-200 ease-out motion-reduce:transition-none active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:ring-offset-0 ${
                    active
                      ? "border-2 border-foreground bg-primary font-medium text-primary-foreground"
                      : done
                        ? "text-foreground hover:bg-card"
                        : "text-muted-foreground hover:bg-card"
                  }`}
                >
                  {done ? <Check aria-hidden="true" className="size-4" /> : null}
                  {done ? <span className="sr-only">Done: </span> : null}
                  {segment.label}
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>
      <main id="main" className="mx-auto w-full max-w-[1440px] px-4 py-6">
        {children}
      </main>

      <Dialog open={clearOpen} onOpenChange={setClearOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear everything?</DialogTitle>
            <DialogDescription>
              This removes the brief and all answers saved in this browser. It cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClearOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={onConfirmClear}
              className="border-2 border-foreground bg-destructive text-card hover:bg-destructive/90"
            >
              Clear everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
