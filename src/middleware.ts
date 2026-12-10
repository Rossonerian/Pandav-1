import { NextResponse, type NextRequest } from "next/server";

const MAX_API_BODY_BYTES = 64 * 1024; // 64 KB
const DEFAULT_RATE_LIMIT_PER_MIN = 20;

type RateBucket = { count: number; resetAt: number };
const memoryBuckets = new Map<string, RateBucket>();

export const SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self' https://*.ingest.sentry.io https://*.sentry.io",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; "),
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "X-Content-Type-Options": "nosniff",
};

function applySecurityHeaders(res: NextResponse): NextResponse {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    res.headers.set(key, value);
  }
  return res;
}

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

function getRateLimitPerMin(): number {
  const raw = Number(process.env.RATE_LIMIT_PER_MIN);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : DEFAULT_RATE_LIMIT_PER_MIN;
}

async function checkRateLimit(
  ip: string,
  limit: number
): Promise<{ allowed: boolean; remaining: number; resetSeconds: number }> {
  const now = Date.now();
  const windowMs = 60_000;
  const bucketId = Math.floor(now / windowMs);
  const resetSeconds = Math.ceil(((bucketId + 1) * windowMs - now) / 1000);

  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (upstashUrl && upstashToken) {
    const key = `briefready:rl:${ip}:${bucketId}`;
    try {
      const res = await fetch(`${upstashUrl.replace(/\/$/, "")}/pipeline`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${upstashToken}`,
          "content-type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", key],
          ["EXPIRE", key, "120", "NX"],
        ]),
      });

      if (res.ok) {
        const data = (await res.json()) as Array<{ result?: number }>;
        const count = Number(data?.[0]?.result ?? 1);
        return {
          allowed: count <= limit,
          remaining: Math.max(0, limit - count),
          resetSeconds,
        };
      }
    } catch {
      // Fail open to in-memory fallback if Upstash is unreachable
    }
  }

  const memKey = `${ip}:${bucketId}`;
  const existing = memoryBuckets.get(memKey);
  if (!existing || existing.resetAt <= now) {
    memoryBuckets.set(memKey, { count: 1, resetAt: now + windowMs });
    if (memoryBuckets.size > 1000) {
      for (const [k, v] of memoryBuckets.entries()) {
        if (v.resetAt <= now) memoryBuckets.delete(k);
      }
    }
    return { allowed: true, remaining: limit - 1, resetSeconds };
  }

  existing.count += 1;
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    resetSeconds,
  };
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/api/")) {
    const contentLength = Number(req.headers.get("content-length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > MAX_API_BODY_BYTES) {
      return applySecurityHeaders(
        NextResponse.json(
          {
            error: {
              code: "BAD_INPUT",
              message: "Request body exceeds size limit",
            },
          },
          { status: 413 }
        )
      );
    }

    const limit = getRateLimitPerMin();
    const ip = getClientIp(req);
    const rl = await checkRateLimit(ip, limit);

    if (!rl.allowed) {
      const res = NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many requests. Please wait a minute and try again.",
          },
        },
        { status: 429 }
      );
      res.headers.set("Retry-After", String(rl.resetSeconds));
      res.headers.set("X-RateLimit-Limit", String(limit));
      res.headers.set("X-RateLimit-Remaining", "0");
      return applySecurityHeaders(res);
    }

    const res = NextResponse.next();
    res.headers.set("X-RateLimit-Limit", String(limit));
    res.headers.set("X-RateLimit-Remaining", String(rl.remaining));
    return applySecurityHeaders(res);
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
