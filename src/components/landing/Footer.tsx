import Link from "next/link";

export function Footer() {
  return (
    <footer className="overflow-hidden bg-background px-5 pt-16 pb-10 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-10 sm:grid-cols-2">
          <nav aria-label="Footer">
            <p className="font-sub text-sm uppercase tracking-[.08em] text-primary">Navigate</p>
            <ul className="mt-4 space-y-2">
              <li>
                <a href="#how" className="inline-flex min-h-11 min-w-11 items-center text-base text-foreground underline-offset-4 hover:underline">
                  How it works
                </a>
              </li>
              <li>
                <a href="#privacy" className="inline-flex min-h-11 min-w-11 items-center text-base text-foreground underline-offset-4 hover:underline">
                  Privacy
                </a>
              </li>
              <li>
                <Link href="/intake" className="inline-flex min-h-11 min-w-11 items-center text-base text-foreground underline-offset-4 hover:underline">
                  Demo
                </Link>
              </li>
            </ul>
          </nav>
          <div>
            <p className="font-sub text-sm uppercase tracking-[.08em] text-primary">Product</p>
            <ul className="mt-4 space-y-2 text-base text-foreground">
              <li className="min-h-11 py-2">Brief</li>
              <li className="min-h-11 py-2">Client email</li>
              <li className="min-h-11 py-2">Checklist</li>
            </ul>
          </div>
        </div>
        <p
          aria-hidden="true"
          className="mt-16 select-none font-display text-[clamp(64px,16vw,220px)] leading-none text-foreground opacity-90"
        >
          BriefReady
        </p>
        <p className="mt-8 text-sm text-foreground">© 2026 BriefReady</p>
      </div>
    </footer>
  );
}

export default Footer;
