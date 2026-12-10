import { GlassButton } from "@/components/glass";

const STEPS = [
  { number: "01", title: "Paste the request", body: "We pull out every requirement." },
  { number: "02", title: "Review", body: "See what's confirmed, unclear or missing." },
  { number: "03", title: "Ask", body: "One question at a time, or send them to the client." },
  { number: "04", title: "Hand off", body: "A checked brief, client email and checklist." },
];

export function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-24 bg-background px-5 py-24 md:px-8">
      <div className="mx-auto max-w-6xl">
        <p className="font-sub text-sm uppercase tracking-[.08em] text-primary">The loop</p>
        <h2 id="how-title" className="mt-3 font-display text-[clamp(36px,5vw,64px)] leading-tight text-foreground">
          From request to brief in four steps.
        </h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-4">
          {STEPS.map((step) => (
            <li key={step.number} className="border-t border-primary/40 pt-5">
              <span className="font-sub text-sm font-semibold text-primary">{step.number}</span>
              <h3 className="mt-2 font-sub text-lg font-semibold text-foreground">{step.title}</h3>
              <p className="mt-2 text-base text-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <p className="text-sm text-foreground">Each answer updates the brief and the clarity score.</p>
          <GlassButton href="/intake" variant="glass">
            Try the demo
          </GlassButton>
        </div>
      </div>
    </section>
  );
}

export default HowItWorks;
