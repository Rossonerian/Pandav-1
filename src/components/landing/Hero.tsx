import { ArrowRight } from "lucide-react";
import { Backdrop, GlassButton } from "@/components/glass";
import { ClarityCard } from "./ClarityCard";

export function Hero() {
  return (
    <Backdrop className="min-h-[100svh]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,var(--background)_0%,color-mix(in_oklab,var(--background)_70%,transparent)_55%,transparent_100%)]"
      />
      <section
        aria-labelledby="hero-title"
        className="relative z-10 mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-center gap-6 px-5 pt-28 pb-16 md:px-8"
      >
        <p className="font-sub text-sm uppercase tracking-[.08em] text-primary">
          For freelancers and small studios
        </p>
        <h1
          id="hero-title"
          className="font-display text-[clamp(44px,7vw,96px)] leading-none max-w-[12ch] text-foreground"
        >
          Client requests in. <span className="font-accent text-primary">Buildable briefs out.</span>
        </h1>
        <p className="max-w-[46ch] font-sans text-lg text-foreground">
          Paste a messy request. BriefReady finds what&apos;s missing, asks the client only what
          matters, and hands you a brief you can quote and build from.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <GlassButton href="/intake" variant="primary">
            Start with a sample request
          </GlassButton>
          <GlassButton href="/intake" variant="square" aria-label="Start with a sample request">
            <ArrowRight aria-hidden="true" className="size-5" />
          </GlassButton>
          <a
            href="#how"
            className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-foreground underline-offset-4 transition-opacity hover:underline active:opacity-80 motion-reduce:transition-none"
          >
            See how it works
          </a>
        </div>
        <div className="mt-6 md:absolute md:bottom-12 md:right-8 md:mt-0">
          <ClarityCard />
        </div>
      </section>
    </Backdrop>
  );
}

export default Hero;
