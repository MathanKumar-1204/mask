/**
 * Sliding-window in-memory rate limiter. Per serverless instance only, so the
 * score endpoint additionally enforces a per-player limit in MongoDB.
 */
const buckets = globalThis.__templeRushRate || (globalThis.__templeRushRate = new Map());

export function rateLimit(key, { limit, windowMs }) {
  const now = Date.now();
  const arr = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) {
    buckets.set(key, arr);
    return { ok: false, retryAfter: Math.ceil((windowMs - (now - arr[0])) / 1000) };
  }
  arr.push(now);
  buckets.set(key, arr);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.length || now - v[v.length - 1] > windowMs) buckets.delete(k);
  }
  return { ok: true };
}
