import pkg from "../../../../package.json";
import { HealthResponseSchema } from "@/engine/api";

/** Report the running package version without caching health checks. */
export function GET() {
  return Response.json(
    HealthResponseSchema.parse({ ok: true, version: pkg.version }),
    { headers: { "Cache-Control": "no-store" } },
  );
}
