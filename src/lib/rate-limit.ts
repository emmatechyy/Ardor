import { NextRequest } from "next/server";

/**
 * In-memory fixed-window rate limiter (per-instance; sufficient for MVP,
 * swap for a shared store like Redis when scaling horizontally).
 */
type Bucket = { count: number; resetAt: number };

const globalStore = globalThis as unknown as { __ardorRateLimit?: Map<string, Bucket> };
const store = (globalStore.__ardorRateLimit ??= new Map<string, Bucket>());

export function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  );
}

/** Returns null when allowed, or the retry-after seconds when limited. */
export function rateLimit(key: string, limit: number, windowMs: number): number | null {
  const now = Date.now();
  const bucket = store.get(key);
  if (!bucket || bucket.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    return Math.ceil((bucket.resetAt - now) / 1000);
  }
  return null;
}

/** Cleanup old buckets occasionally to avoid unbounded memory. */
export function sweepRateLimitStore(): void {
  const now = Date.now();
  for (const [key, bucket] of store) {
    if (bucket.resetAt <= now) store.delete(key);
  }
}
