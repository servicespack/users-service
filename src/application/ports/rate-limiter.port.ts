export interface RateLimitResult {
  success: boolean
  limit: number
  remaining: number
  resetTime: number
}

export interface IRateLimiter {
  hit: (key: string) => Promise<RateLimitResult>
  reset: (key: string) => Promise<void>
  resetAll: () => Promise<void>
}
