"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { Backdrop, GlassButton, GlassPanel } from "@/components/glass";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

// Generic marks, not brand logos. Decorative only.
function ProviderMark({ kind }: { kind: "google" | "github" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" className="shrink-0">
      {kind === "google" ? (
        <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
      ) : (
        <path d="M10 3a7 7 0 0 0-2.2 13.6c.35.06.48-.15.48-.34v-1.2c-1.95.42-2.36-.94-2.36-.94-.32-.81-.78-1.03-.78-1.03-.64-.43.05-.42.05-.42.7.05 1.07.72 1.07.72.63 1.07 1.64.76 2.04.58.06-.45.24-.76.44-.94-1.56-.18-3.2-.78-3.2-3.47 0-.77.27-1.39.72-1.88-.07-.18-.31-.89.07-1.86 0 0 .59-.19 1.93.72a6.7 6.7 0 0 1 3.52 0c1.34-.91 1.93-.72 1.93-.72.38.97.14 1.68.07 1.86.45.49.72 1.11.72 1.88 0 2.7-1.65 3.29-3.21 3.46.25.22.48.65.48 1.31v1.94c0 .19.13.41.49.34A7 7 0 0 0 10 3z" fill="currentColor" />
      )}
    </svg>
  );
}

export default function SignInPage() {
  const router = useRouter();

  function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    // The typed address is deliberately not read, stored or sent.
    event.preventDefault();
    router.push("/signin/consent?p=email");
  }

  return (
    <Backdrop>
      <main className="relative flex min-h-dvh items-center justify-center p-4">
        <GlassPanel as="section" className="w-full max-w-md">
          <div className="flex flex-col gap-6 p-6 text-foreground">
            <header className="flex flex-col gap-1">
              <h1 className="font-display text-3xl font-bold leading-tight">Sign in to BriefReady</h1>
              <p className="font-sub text-sm text-muted-foreground">Demo workspace</p>
            </header>

            <div className="flex flex-col gap-3">
              <GlassButton href="/signin/consent?p=google" variant="glass" className="w-full">
                <ProviderMark kind="google" />
                Continue with Google (demo)
              </GlassButton>
              <GlassButton href="/signin/consent?p=github" variant="glass" className="w-full">
                <ProviderMark kind="github" />
                Continue with GitHub (demo)
              </GlassButton>
            </div>

            <div className="flex items-center gap-3 font-sub text-sm text-muted-foreground">
              <Separator className="flex-1 bg-foreground/30" />
              <span>or</span>
              <Separator className="flex-1 bg-foreground/30" />
            </div>

            <form className="flex flex-col gap-3" onSubmit={handleEmailSubmit}>
              <div className="flex flex-col gap-2">
                <Label htmlFor="signin-email" className="font-sub text-foreground">
                  Email
                </Label>
                <Input
                  id="signin-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@studio.com"
                  className="min-h-11 bg-background/90 text-foreground"
                />
              </div>
              <GlassButton type="submit" variant="primary" className="w-full">
                Send magic link (demo)
              </GlassButton>
            </form>

            <p className="font-sans text-sm text-muted-foreground">
              This is a simulated sign-in. Nothing is sent.
            </p>

            <Link
              href="/intake"
              className="font-sub flex min-h-11 items-center justify-center rounded-full text-sm font-semibold text-foreground underline underline-offset-4 outline-none transition-transform duration-200 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-[3px] focus-visible:ring-offset-background motion-reduce:active:scale-100"
            >
              Skip and try the app
            </Link>
          </div>
        </GlassPanel>
      </main>
    </Backdrop>
  );
}
