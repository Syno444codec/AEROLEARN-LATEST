import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from './auth.ts';

export type RateLimitStoreType = 'redis-rest' | 'memory';

export interface RateLimitDecision {
  allowed: boolean;
  count: number;
  remaining: number;
  limit: number;
  resetAtMs: number;
  storeType: RateLimitStoreType;
}

export interface DistributedRateLimitStore {
  readonly storeType: RateLimitStoreType;
  consume(key: string, windowMs: number, maxRequests: number): Promise<RateLimitDecision>;
}

/**
 * Distributed rate-limit store backed by an HTTP Redis REST API (e.g. Upstash Redis
 * or Cloud Run Redis REST gateway). Computes deterministic time-bucket keys so
 * multiple Google Cloud Run instances share exact atomic per-user counters.
 */
export class RedisRestRateLimitStore implements DistributedRateLimitStore {
  readonly storeType: RateLimitStoreType = 'redis-rest';
  private readonly baseUrl: string;
  private readonly token: string;
  private readonly timeoutMs: number;

  constructor(baseUrl: string, token: string, timeoutMs = 2500) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.token = token;
    this.timeoutMs = timeoutMs;
  }

  async consume(key: string, windowMs: number, maxRequests: number): Promise<RateLimitDecision> {
    const now = Date.now();
    const bucket = Math.floor(now / windowMs);
    const resetAtMs = (bucket + 1) * windowMs;
    const ttlMs = Math.max(1000, resetAtMs - now + 1000);
    const bucketKey = `rl:${key}:${bucket}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', bucketKey],
          ['PEXPIRE', bucketKey, String(ttlMs), 'NX'],
        ]),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Redis REST HTTP ${response.status}`);
      }

      const data = (await response.json()) as Array<{ result?: number; error?: string }>;
      if (!Array.isArray(data) || typeof data[0]?.result !== 'number') {
        throw new Error(data?.[0]?.error || 'Unexpected Redis REST pipeline response.');
      }

      const count = data[0].result;
      const allowed = count <= maxRequests;
      const remaining = Math.max(0, maxRequests - count);
      return {
        allowed,
        count,
        remaining,
        limit: maxRequests,
        resetAtMs,
        storeType: this.storeType,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

/**
 * Local single-instance fallback store used when a distributed Redis store is not configured.
 */
export class InMemoryRateLimitStore implements DistributedRateLimitStore {
  readonly storeType: RateLimitStoreType = 'memory';
  private readonly buckets = new Map<string, { count: number; resetAtMs: number }>();
  private lastPruneAt = 0;

  async consume(key: string, windowMs: number, maxRequests: number): Promise<RateLimitDecision> {
    const now = Date.now();
    const bucket = Math.floor(now / windowMs);
    const resetAtMs = (bucket + 1) * windowMs;
    const bucketKey = `rl:${key}:${bucket}`;

    if (now - this.lastPruneAt > windowMs) {
      this.lastPruneAt = now;
      for (const [k, entry] of this.buckets.entries()) {
        if (entry.resetAtMs <= now) {
          this.buckets.delete(k);
        }
      }
    }

    const existing = this.buckets.get(bucketKey);
    const nextCount = existing && existing.resetAtMs > now ? existing.count + 1 : 1;
    this.buckets.set(bucketKey, { count: nextCount, resetAtMs });

    return {
      allowed: nextCount <= maxRequests,
      count: nextCount,
      remaining: Math.max(0, maxRequests - nextCount),
      limit: maxRequests,
      resetAtMs,
      storeType: this.storeType,
    };
  }
}

export interface RateLimiterOptions {
  primaryStore: DistributedRateLimitStore;
  fallbackStore?: DistributedRateLimitStore;
  windowMs: number;
  maxRequests: number;
  failClosed?: boolean;
  keyPrefix?: string;
}

export function createConfiguredRateLimiter(overrides?: Partial<RateLimiterOptions>) {
  const windowMs =
    overrides?.windowMs ??
    Math.max(5000, Number(process.env.AI_RATE_LIMIT_WINDOW_MS) || 60_000);
  const maxRequests =
    overrides?.maxRequests ??
    Math.max(1, Number(process.env.AI_RATE_LIMIT_MAX_REQUESTS) || 15);
  const failClosed =
    overrides?.failClosed ?? process.env.RATE_LIMIT_FAIL_CLOSED === 'true';

  const redisUrl = process.env.RATE_LIMIT_REDIS_URL?.trim();
  const redisToken = process.env.RATE_LIMIT_REDIS_TOKEN?.trim();

  const fallbackStore = overrides?.fallbackStore ?? new InMemoryRateLimitStore();
  const primaryStore =
    overrides?.primaryStore ??
    (redisUrl && redisToken
      ? new RedisRestRateLimitStore(redisUrl, redisToken)
      : fallbackStore);

  const keyPrefix = overrides?.keyPrefix ?? 'ai';
  let warnedFallback = false;

  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    const uid = req.authUser?.uid;
    const identityKey = uid ? `uid:${uid}` : `ip:${req.ip || 'unknown'}`;
    const fullKey = `${keyPrefix}:${identityKey}`;

    let decision: RateLimitDecision;
    try {
      decision = await primaryStore.consume(fullKey, windowMs, maxRequests);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (failClosed) {
        console.error('Distributed rate limit store unavailable (fail-closed):', msg);
        res.status(503).json({
          error: 'Rate limiting service is temporarily unavailable. Please try again shortly.',
        });
        return;
      }
      if (!warnedFallback) {
        warnedFallback = true;
        console.warn('Distributed rate limit store unavailable, falling back to memory:', msg);
      }
      decision = await fallbackStore.consume(fullKey, windowMs, maxRequests);
    }

    const retryAfterSeconds = Math.max(1, Math.ceil((decision.resetAtMs - Date.now()) / 1000));
    res.setHeader('X-RateLimit-Limit', String(decision.limit));
    res.setHeader('X-RateLimit-Remaining', String(decision.remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(decision.resetAtMs / 1000)));
    res.setHeader('X-RateLimit-Store', decision.storeType);

    if (!decision.allowed) {
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        error: `Too many AI requests. Please wait ${retryAfterSeconds}s before trying again.`,
        retryAfterSeconds,
      });
      return;
    }

    next();
  };
}
