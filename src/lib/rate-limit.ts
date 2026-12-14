type Bucket = {
  count: number;
  resetAt: number;
};

const windows = new Map<string, Bucket>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_HITS = 5;

/** The visitor's address as seen by the hosting platform. */
export function clientKey(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

export function clearLimit(key: string) {
  windows.delete(key);
}

export function rateLimit(key: string, maxHits = MAX_HITS) {
  const now = Date.now();
  const current = windows.get(key);

  if (!current || now > current.resetAt) {
    windows.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true, remaining: maxHits - 1 };
  }

  if (current.count >= maxHits) {
    return { ok: false, remaining: 0, retryAt: current.resetAt };
  }

  current.count += 1;
  return { ok: true, remaining: maxHits - current.count };
}
