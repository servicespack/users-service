import type { IRateLimiter, RateLimitResult } from '../../application/ports/rate-limiter.port.js'

interface RateLimitOptions {
  max: number
  windowMs: number
}

interface RateLimitEntry {
  timestamps: number[]
}

export class InMemoryRateLimiter implements IRateLimiter {
  private readonly store = new Map<string, RateLimitEntry>()

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
  ) {}

  async hit(key: string): Promise<RateLimitResult> {
    const now = Date.now()

    let entry = this.store.get(key)

    if (!entry) {
      entry = { timestamps: [] }
      this.store.set(key, entry)
    }

    const windowStart = now - this.windowMs

    // Remove expired timestamps (sliding window)
    entry.timestamps = entry.timestamps.filter(ts => ts > windowStart)

    // Calculate reset time based on the oldest timestamp in the window
    const resetTime = entry.timestamps.length > 0
      ? Math.ceil((entry.timestamps[0] + this.windowMs) / 1000)
      : Math.ceil((now + this.windowMs) / 1000)

    if (entry.timestamps.length >= this.max) {
      return {
        success: false,
        limit: this.max,
        remaining: 0,
        resetTime,
      }
    }

    // Record this hit
    entry.timestamps.push(now)

    const remaining = Math.max(0, this.max - entry.timestamps.length)

    return {
      success: true,
      limit: this.max,
      remaining,
      resetTime,
    }
  }

  async reset(key: string): Promise<void> {
    this.store.delete(key)
  }

  async resetAll(): Promise<void> {
    this.store.clear()
  }
}

export function createRateLimiter(options: RateLimitOptions): IRateLimiter {
  return new InMemoryRateLimiter(options.max, options.windowMs)
}
