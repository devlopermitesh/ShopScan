type Metric =
  | "qr.cache.hit"
  | "qr.cache.miss"
  | "qr.cache.error"
  | "qr.cache.invalidated"
  | "qr.cache.invalidation_failed"
  | "qr.redis.lookup.duration"
  | "qr.db.lookup.duration"
  | "qr.db.eligibility.duration"
  | "qr.redirect.duration";

// Emit bounded, per-process summaries on traffic. No per-slug or per-tenant labels.
const totals = new Map<Metric, { count: number; totalMs: number; maxMs: number }>();
let nextReport = 0;
export function observe(name: Metric, durationMs = 0) {
  const bucket = totals.get(name) ?? { count: 0, totalMs: 0, maxMs: 0 };
  bucket.count++;
  bucket.totalMs += durationMs;
  bucket.maxMs = Math.max(bucket.maxMs, durationMs);
  totals.set(name, bucket);
  if (Date.now() >= nextReport) {
    console.info("qr.metrics", Object.fromEntries(totals));
    totals.clear();
    nextReport = Date.now() + 60000;
  }
}

export async function timed<T>(name: Metric, operation: () => Promise<T>) {
  const start = performance.now();
  try {
    return await operation();
  } finally {
    observe(name, performance.now() - start);
  }
}
