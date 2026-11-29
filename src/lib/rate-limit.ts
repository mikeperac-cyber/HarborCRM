type Bucket = {
  timestamps: number[];
};

const globalForRateLimit = globalThis as unknown as {
  rateLimitBuckets?: Map<string, Bucket>;
};

const buckets =
  globalForRateLimit.rateLimitBuckets ??
  (globalForRateLimit.rateLimitBuckets = new Map<string, Bucket>());

/**
 * Lightweight sliding-window rate limiter (in-memory per server instance).
 * Returns `{ allowed: true }` when within the limit, or `{ allowed: false, retryAfterSeconds }`.
 */
export function checkRateLimit(
  key: string,
  options: { maxRequests: number; windowMs: number }
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const now = Date.now();
  const windowStart = now - options.windowMs;

  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > windowStart);

  if (bucket.timestamps.length >= options.maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + options.windowMs - now) / 1000)
    );
    buckets.set(key, bucket);
    return { allowed: false, retryAfterSeconds };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);

  // Prevent unbounded growth if many unique keys hit the instance.
  if (buckets.size > 5000) {
    for (const [k, b] of buckets.entries()) {
      if (b.timestamps.every((t) => t <= windowStart)) {
        buckets.delete(k);
      }
    }
  }

  return { allowed: true };
}
