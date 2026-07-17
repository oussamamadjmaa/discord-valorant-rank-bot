import type { RequestHandler } from 'express';

interface RateLimitOptions {
  maxRequests: number;
  windowMs: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

/** A process-local fixed-window limiter. Use a shared store when running multiple instances. */
export function createRateLimiter({ maxRequests, windowMs }: RateLimitOptions): RequestHandler {
  const requests = new Map<string, RateLimitEntry>();
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of requests) {
      if (entry.resetAt <= now) requests.delete(key);
    }
  }, windowMs);
  cleanupTimer.unref();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip ?? 'unknown';
    const existing = requests.get(key);
    const entry = !existing || existing.resetAt <= now
      ? { count: 0, resetAt: now + windowMs }
      : existing;

    entry.count += 1;
    requests.set(key, entry);
    const remaining = Math.max(0, maxRequests - entry.count);
    res.setHeader('RateLimit-Limit', maxRequests);
    res.setHeader('RateLimit-Remaining', remaining);
    res.setHeader('RateLimit-Reset', Math.ceil(entry.resetAt / 1_000));

    if (entry.count > maxRequests) {
      res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1_000));
      res.status(429).send('Too many requests. Please try again later.');
      return;
    }

    next();
  };
}
