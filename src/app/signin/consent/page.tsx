"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Backdrop, GlassButton, GlassPanel } from "@/components/glass";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/lib/auth";
import { demoIdentityFor, parseProvider } from "@/lib/demoAuth";

function ConsentCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const provider = parseProvider(searchParams.get("p"));
  const [busy, setBusy] = useState(false);
  const { mode, signIn } = useAuth();
  const skipConsent = mode === "authjs" && provider !== null;

  // Auth.js mode: the provider shows its own consent screen, so go straight there.
  useEffect(() => {
    if (skipConsent && provider !== null) void signIn(provider, { callbackUrl: "/intake" });
  }, [skipConsent, provider, signIn]);

  if (skipConsent) {
    return (
      <div className="flex flex-col gap-6 p-6 text-foreground" role="status">
        <h1 className="font-display text-3xl font-bold leading-tight">Redirecting…</h1>
      </div>
    );
  }

  if (provider === null) {
    return (
      <div className="flex flex-col gap-6 p-6 text-foreground">
        <h1 className="font-display text-3xl font-bold leading-tight">Unknown sign-in option.</h1>
        <Link
          href="/signin"
          className="font-sub flex min-h-11 items-center justify-center rounded-full text-sm font-semibold text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-[3px] focus-visible:ring-offset-background"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  const identity = demoIdentityFor(provider);

  const handleAllow = () => {
    if (busy) return;
    setBusy(true);
    void signIn(provider, { callbackUrl: "/intake" }).then(() => router.push("/intake"));
  };

  return (
    <div className="flex flex-col gap-6 p-6 text-foreground">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-3xl font-bold leading-tight">BriefReady wants to:</h1>
      </header>

      <ul className="flex flex-col gap-2 font-sans text-base text-foreground/90">
        <li className="flex gap-2">
          <span aria-hidden="true">•</span>
          See your name and email
        </li>
        <li className="flex gap-2">
          <span aria-hidden="true">•</span>
          Nothing else. No access to your files.
        </li>
      </ul>

      <div className="flex items-center gap-3 rounded-2xl bg-foreground/10 p-3">
        <Avatar className="size-11">
          <AvatarFallback className="bg-primary font-sub text-sm font-semibold text-primary-foreground">
            {identity.initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col">
          <span className="font-sub truncate text-sm font-semibold">{identity.name}</span>
          <span className="font-sans truncate text-sm text-muted-foreground">{identity.email}</span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <GlassButton
          variant="primary"
          className="w-full"
          onClick={handleAllow}
          disabled={busy}
        >
          {busy ? "Signing you in…" : "Allow"}
        </GlassButton>
        <GlassButton href="/signin" variant="glass" className="w-full">
          Cancel
        </GlassButton>
      </div>
    </div>
  );
}

export default function ConsentPage() {
  return (
    <Backdrop>
      <main className="relative flex min-h-dvh items-center justify-center p-4">
        <GlassPanel as="section" className="w-full max-w-md">
          <Suspense fallback={null}>
            <ConsentCard />
          </Suspense>
        </GlassPanel>
      </main>
    </Backdrop>
  );
}
