import type { NextFunction, Request, Response } from 'express'

import type { IRateLimiter } from '../../application/ports/rate-limiter.port.js'

function getClientIp(request: Request): string {
  const forwarded = request.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim()
  }
  return request.ip ?? request.socket.remoteAddress ?? 'unknown'
}

function rateLimit(limiter: IRateLimiter) {
  return async (request: Request, response: Response, next: NextFunction) => {
    const user = request.user
    const key = user?.id ? `${user.id}:${getClientIp(request)}` : getClientIp(request)

    try {
      const result = await limiter.hit(key)

      response.set('X-RateLimit-Limit', String(result.limit))
      response.set('X-RateLimit-Remaining', String(result.remaining))
      response.set('X-RateLimit-Reset', String(result.resetTime))

      if (!result.success) {
        const retryAfter = Math.max(0, result.resetTime - Math.ceil(Date.now() / 1000))
        response.set('Retry-After', String(retryAfter))
        return response.status(429).json({
          error: 'Rate limit exceeded',
        })
      }

      return next()
    }
    catch (error) {
      // If the rate limiter fails, log and let the request through
      // (fail open, don't block the user)
      console.error('Rate limiter error:', error)
      return next()
    }
  }
}

export default rateLimit
