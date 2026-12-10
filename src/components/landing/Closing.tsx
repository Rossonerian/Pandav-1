import { GlassButton } from "@/components/glass";

export function Closing() {
  return (
    <section aria-labelledby="closing-title" className="bg-background px-5 py-24 md:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-8">
        <h2
          id="closing-title"
          className="font-display text-[clamp(40px,8vw,120px)] leading-none text-foreground"
        >
          Stop guessing what <span className="font-accent text-primary">the client meant.</span>
        </h2>
        <GlassButton href="/intake" variant="primary">
          Start with a sample request
        </GlassButton>
      </div>
    </section>
  );
}

export default Closing;
