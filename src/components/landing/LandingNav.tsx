import Link from "next/link";
import { GlassButton, GlassPanel } from "@/components/glass";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

export function LandingNav() {
  return (
    <header className="fixed inset-x-0 top-4 z-20 px-4">
      <a
        href="#main"
        className="sr-only rounded-full bg-background px-4 py-2 text-sm font-semibold text-foreground focus:not-sr-only focus:absolute focus:left-4 focus:top-0 focus:z-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Skip to content
      </a>
      <GlassPanel className="mx-auto h-14 max-w-5xl rounded-full bg-[color-mix(in_oklab,var(--background)_82%,transparent)] backdrop-blur-xl">
        <nav aria-label="Primary" className="flex h-full items-center justify-between gap-3 px-3 sm:px-5">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center font-display text-xl font-semibold text-foreground no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            BriefReady
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            <a
              href="#how"
              className="hidden min-h-11 items-center px-2 text-sm font-semibold text-foreground underline-offset-4 transition-opacity hover:underline active:opacity-80 motion-reduce:transition-none md:inline-flex focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              How it works
            </a>
            <a
              href="#privacy"
              className="hidden min-h-11 items-center px-2 text-sm font-semibold text-foreground underline-offset-4 transition-opacity hover:underline active:opacity-80 motion-reduce:transition-none md:inline-flex focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Privacy
            </a>
            <span className="hidden sm:inline-flex">
              <GlassButton href="/signin" variant="glass">
                Sign in
              </GlassButton>
            </span>
            <ThemeToggle className="hidden sm:inline-flex" />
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
