import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const MAX_API_BODY_BYTES = 64 * 1024; // 64 KB
const DEFAULT_RATE_LIMIT_PER_MIN = 20;
const WINDOW_MS = 60_000;

// In-memory fallback for local dev, CI, and mock mode when Upstash is not configured.
const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' https://fonts.gstatic.com data:",
  "connect-src 'self' https://*.sentry.io https://*.ingest.sentry.io",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("Content-Security-Policy", CSP_HEADER);
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );
  return res;
}

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip") ?? "127.0.0.1";
}

function getRateLimitPerMin(): number {
  const raw = Number(process.env.RATE_LIMIT_PER_MIN);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : DEFAULT_RATE_LIMIT_PER_MIN;
}

async function checkRateLimit(
  ip: string,
  limit: number
): Promise<{ allowed: boolean; remaining: number; resetSeconds: number }> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (upstashUrl && upstashToken) {
    const bucket = Math.floor(Date.now() / WINDOW_MS);
    const key = `briefready:rl:${ip}:${bucket}`;
    try {
      const res = await fetch(`${upstashUrl.replace(/\/$/, "")}/pipeline`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${upstashToken}`,
          "content-type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", key],
          ["EXPIRE", key, 60, "NX"],
        ]),
      });

      if (res.ok) {
        const data = (await res.json()) as Array<{ result?: number }>;
        const count = Number(data[0]?.result ?? 1);
        return {
          allowed: count <= limit,
          remaining: Math.max(0, limit - count),
          resetSeconds: 60,
        };
      }
    } catch {
      // Fall through to in-memory limiter if Upstash is temporarily unreachable.
    }
  }

  const now = Date.now();
  const existing = memoryBuckets.get(ip);
  if (!existing || now >= existing.resetAt) {
    memoryBuckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, remaining: Math.max(0, limit - 1), resetSeconds: 60 };
  }

  existing.count += 1;
  const resetSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    resetSeconds,
  };
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/api/")) {
    if (req.method === "POST" || req.method === "PUT" || req.method === "PATCH") {
      const contentLength = Number(req.headers.get("content-length") ?? "0");
      if (Number.isFinite(contentLength) && contentLength > MAX_API_BODY_BYTES) {
        return applySecurityHeaders(
          NextResponse.json(
            {
              error: {
                code: "BAD_INPUT",
                message: "Request body exceeds maximum allowed size",
              },
            },
            { status: 413 }
          )
        );
      }
    }

    const limit = getRateLimitPerMin();
    const ip = getClientIp(req);
    const rate = await checkRateLimit(ip, limit);

    if (!rate.allowed) {
      const res = NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many requests. Please wait a moment and try again.",
          },
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.resetSeconds),
            "X-RateLimit-Limit": String(limit),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
      return applySecurityHeaders(res);
    }

    const res = NextResponse.next();
    res.headers.set("X-RateLimit-Limit", String(limit));
    res.headers.set("X-RateLimit-Remaining", String(rate.remaining));
    return applySecurityHeaders(res);
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
