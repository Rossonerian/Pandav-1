import Link from "next/link";
import { GlassButton, GlassPanel } from "@/components/glass";

export function LandingNav() {
  return (
    <header className="fixed inset-x-0 top-4 z-20 px-4">
      <GlassPanel className="mx-auto h-14 max-w-5xl rounded-full">
        <nav aria-label="Primary" className="flex h-full items-center justify-between gap-3 px-3 sm:px-5">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center font-display text-xl font-semibold text-foreground no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            BriefReady
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            <a
              href="#how"
              className="hidden min-h-11 items-center px-2 text-sm font-semibold text-foreground underline-offset-4 transition-opacity hover:underline active:opacity-80 motion-reduce:transition-none md:inline-flex"
            >
              How it works
            </a>
            <a
              href="#privacy"
              className="hidden min-h-11 items-center px-2 text-sm font-semibold text-foreground underline-offset-4 transition-opacity hover:underline active:opacity-80 motion-reduce:transition-none md:inline-flex"
            >
              Privacy
            </a>
            <GlassButton href="/signin" variant="glass">
              Sign in
            </GlassButton>
            <GlassButton href="/intake" variant="primary">
              Try the demo
            </GlassButton>
          </div>
        </nav>
      </GlassPanel>
    </header>
  );
}

export default LandingNav;
