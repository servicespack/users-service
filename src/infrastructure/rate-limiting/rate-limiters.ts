import type { IRateLimiter } from '../../application/ports/rate-limiter.port'

/**
 * Rate limiter registry - allows tests to reset all rate limiters
 * without importing the full router.
 */
const rateLimiters = new Set<IRateLimiter>()

export function registerRateLimiter(limiter: IRateLimiter): IRateLimiter {
  rateLimiters.add(limiter)
  return limiter
}

/**
 * Resets all registered rate limiter states.
 * Intended for use in tests only.
 */
export async function resetAllRateLimiters(): Promise<void> {
  await Promise.all([...rateLimiters].map(limiter => limiter.resetAll()))
}
