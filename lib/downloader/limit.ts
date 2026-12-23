const buckets = new Map<string, number[]>();

const LIMIT = 24;
const WINDOW_MS = 60_000;

/** Token bucket sederhana per IP; cukup untuk mencegah penyalahgunaan ringan. */
export function allowRequest(key: string): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter((stamp) => now - stamp < WINDOW_MS);

  if (recent.length >= LIMIT) {
    const oldest = recent[0] ?? now;
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000)) };
  }

  recent.push(now);
  buckets.set(key, recent);

  if (buckets.size > 500) {
    for (const [bucketKey, stamps] of buckets) {
      if (stamps.every((stamp) => now - stamp >= WINDOW_MS)) buckets.delete(bucketKey);
    }
  }

  return { allowed: true, retryAfter: 0 };
}
