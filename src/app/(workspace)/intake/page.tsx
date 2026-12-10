// STUB(Divyansh Rai): placeholder until Divyansh Rai lands real impl
"use client";

import Link from "next/link";
import { useBrief } from "@/engine/store/BriefProvider";
import { Card } from "@/components/ui/Card";
import { buttonStyles } from "@/components/ui/Button";

export default function IntakePage() {
  const { brief } = useBrief();

  return (
    <section className="space-y-6">
      <h1 className="font-heading text-3xl font-semibold text-ink">Intake</h1>
      <Card className="p-6">
        <h2 className="mb-3 font-sans text-sm font-medium text-muted">Client request</h2>
        <pre className="whitespace-pre-wrap font-mono text-sm leading-relaxed text-ink">
          {brief.request}
        </pre>
      </Card>
      <Link href="/interview" className={buttonStyles("primary")}>
        Start the interview
      </Link>
    </section>
  );
}
