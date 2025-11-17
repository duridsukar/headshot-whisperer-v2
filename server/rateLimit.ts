/**
 * In-Memory Rate Limiter
 *
 * Simple, effective rate limiting without external dependencies.
 * Tracks requests by IP address with automatic cleanup.
 */

export interface RateLimitConfig {
  windowMs: number;      // Time window in milliseconds
  maxRequests: number;   // Max requests per window
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;       // Unix timestamp when limit resets
  retryAfter?: number;   // Seconds until next allowed request
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export class RateLimiter {
  private store = new Map<string, RateLimitEntry>();
  private cleanupInterval: NodeJS.Timeout;

  constructor(private config: RateLimitConfig) {
    // Cleanup old entries every minute
    this.cleanupInterval = setInterval(() => this.cleanup(), 60000);
  }

  /**
   * Check if request is allowed
   */
  check(identifier: string): RateLimitResult {
    const now = Date.now();
    const entry = this.store.get(identifier);

    // No previous requests or window expired
    if (!entry || now > entry.resetAt) {
      const resetAt = now + this.config.windowMs;
      this.store.set(identifier, {
        count: 1,
        resetAt,
      });

      return {
        allowed: true,
        remaining: this.config.maxRequests - 1,
        resetAt,
      };
    }

    // Within rate limit
    if (entry.count < this.config.maxRequests) {
      entry.count++;
      this.store.set(identifier, entry);

      return {
        allowed: true,
        remaining: this.config.maxRequests - entry.count,
        resetAt: entry.resetAt,
      };
    }

    // Rate limit exceeded
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    return {
      allowed: false,
      remaining: 0,
      resetAt: entry.resetAt,
      retryAfter,
    };
  }

  /**
   * Remove expired entries
   */
  private cleanup() {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.resetAt) {
        this.store.delete(key);
      }
    }
  }

  /**
   * Get current stats (for monitoring)
   */
  getStats() {
    return {
      totalTracked: this.store.size,
      config: this.config,
    };
  }

  /**
   * Reset a specific identifier (admin function)
   */
  reset(identifier: string) {
    this.store.delete(identifier);
  }

  /**
   * Clear all limits (admin function)
   */
  resetAll() {
    this.store.clear();
  }

  /**
   * Cleanup on shutdown
   */
  destroy() {
    clearInterval(this.cleanupInterval);
    this.store.clear();
  }
}

/**
 * Create rate limiter instances
 */
export const createRateLimiter = (config: RateLimitConfig) => {
  return new RateLimiter(config);
};
