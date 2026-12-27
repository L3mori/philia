interface Bucket {
  hits: number[];
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 4000;

export interface RateLimitResult {
  ok: boolean;
  retryAfterSec: number;
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  return forwarded || realIp || "unknown";
}

function prune(now: number, windowMs: number, hits: number[]): number[] {
  return hits.filter((stamp) => now - stamp < windowMs);
}

export function rateLimit(
  request: Request,
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const bucketKey = `${key}:${clientIp(request)}`;
  const current = buckets.get(bucketKey) ?? { hits: [] };
  current.hits = prune(now, windowMs, current.hits);

  if (current.hits.length >= limit) {
    const oldest = current.hits[0] ?? now;
    buckets.set(bucketKey, current);
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000)),
    };
  }

  current.hits.push(now);
  buckets.set(bucketKey, current);

  if (buckets.size > MAX_BUCKETS) {
    for (const [entryKey, bucket] of buckets) {
      bucket.hits = prune(now, windowMs, bucket.hits);
      if (bucket.hits.length === 0) buckets.delete(entryKey);
      if (buckets.size <= MAX_BUCKETS * 0.8) break;
    }
  }

  return { ok: true, retryAfterSec: 0 };
}

export function tooManyRequests(retryAfterSec: number): Response {
  return Response.json(
    { ok: false, error: "rate_limited" },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSec) },
    },
  );
}

export async function readJsonBody<T>(request: Request, maxBytes: number): Promise<T | null> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > maxBytes) return null;
  const text = await request.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
