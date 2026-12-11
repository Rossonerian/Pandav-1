import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      version: process.env.NEXT_PUBLIC_APP_VERSION ?? "0.1.0",
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
