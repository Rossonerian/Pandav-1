export function Statement() {
  return (
    <section aria-labelledby="statement-title" className="border-y border-primary/30 bg-background px-5 py-24 md:px-8">
      <div className="mx-auto max-w-4xl">
        <h2 id="statement-title" className="font-display text-[clamp(36px,5vw,64px)] leading-tight text-foreground">
          Most projects go wrong before the first line of code. In the brief.
        </h2>
        <p className="mt-6 max-w-[52ch] text-lg text-foreground">
          BriefReady checks every requirement against the client&apos;s own words before you quote.
        </p>
      </div>
    </section>
  );
}

export default Statement;
