// STUB(Divyansh Rai): placeholder until Divyansh Rai lands real impl
import { ClipboardCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { GlassButton } from "@/components/glass/GlassButton";

export default function ReadbackPage() {
  return (
    <section className="space-y-6">
      <h1 className="font-display text-[32px] font-bold leading-10 text-foreground">Read-back</h1>
      <Card className="space-y-4 p-6">
        <ClipboardCheck aria-hidden="true" className="size-8 text-primary" />
        <p className="font-sans text-base text-foreground">
          The read-back appears here once the interview is complete.
        </p>
        <GlassButton variant="glass" href="/interview">
          Back to the interview
        </GlassButton>
      </Card>
    </section>
  );
}
