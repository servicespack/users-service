import type { NextFunction, Request, Response } from 'express'
import type { IRateLimiter } from '../../application/ports/rate-limiter.port'

import { beforeEach, describe, expect, it, vi } from 'vitest'
import rateLimit from './rate-limit'

describe('rateLimit Middleware', () => {
  let mockRequest: Partial<Request>
  let mockResponse: Partial<Response>
  let nextFunction: NextFunction
  let mockRateLimiter: IRateLimiter

  beforeEach(() => {
    mockRequest = {
      headers: {},
      ip: '127.0.0.1',
      socket: { remoteAddress: '127.0.0.1' } as any,
    }
    mockResponse = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
      set: vi.fn(),
    }
    nextFunction = vi.fn()
    mockRateLimiter = {
      hit: vi.fn().mockResolvedValue({
        success: true,
        limit: 5,
        remaining: 4,
        resetTime: Math.ceil((Date.now() + 60000) / 1000),
      }),
      reset: vi.fn().mockResolvedValue(undefined),
      resetAll: vi.fn().mockResolvedValue(undefined),
    }
  })

  it('should call next when rate limit is not exceeded', async () => {
    const middleware = rateLimit(mockRateLimiter)
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction)

    expect(nextFunction).toHaveBeenCalled()
    expect(mockResponse.set).toHaveBeenCalledWith('X-RateLimit-Limit', '5')
    expect(mockResponse.set).toHaveBeenCalledWith('X-RateLimit-Remaining', '4')
  })

  it('should return 429 when rate limit is exceeded', async () => {
    vi.mocked(mockRateLimiter.hit).mockResolvedValue({
      success: false,
      limit: 5,
      remaining: 0,
      resetTime: Math.ceil((Date.now() + 60000) / 1000),
    })

    const middleware = rateLimit(mockRateLimiter)
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction)

    expect(mockResponse.status).toHaveBeenCalledWith(429)
    expect(mockResponse.json).toHaveBeenCalledWith({ error: 'Rate limit exceeded' })
    expect(nextFunction).not.toHaveBeenCalled()
  })

  it('should use IP as key when user is not authenticated', async () => {
    const middleware = rateLimit(mockRateLimiter)
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction)

    expect(mockRateLimiter.hit).toHaveBeenCalledWith('127.0.0.1')
  })

  it('should use user ID + IP as key when user is authenticated', async () => {
    mockRequest.user = { id: 'user-123', roles: [] }

    const middleware = rateLimit(mockRateLimiter)
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction)

    expect(mockRateLimiter.hit).toHaveBeenCalledWith('user-123:127.0.0.1')
  })

  it('should use x-forwarded-for header when available', async () => {
    mockRequest.headers = { 'x-forwarded-for': '203.0.113.5, 70.41.3.18' }

    const middleware = rateLimit(mockRateLimiter)
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction)

    expect(mockRateLimiter.hit).toHaveBeenCalledWith('203.0.113.5')
  })

  it('should set Retry-After header when rate limit is exceeded', async () => {
    const resetTime = Math.ceil((Date.now() + 60000) / 1000)
    vi.mocked(mockRateLimiter.hit).mockResolvedValue({
      success: false,
      limit: 5,
      remaining: 0,
      resetTime,
    })

    const middleware = rateLimit(mockRateLimiter)
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction)

    expect(mockResponse.set).toHaveBeenCalledWith('Retry-After', expect.any(String))
  })

  it('should call next and log error when rate limiter throws', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(mockRateLimiter.hit).mockRejectedValue(new Error('Limiter error'))

    const middleware = rateLimit(mockRateLimiter)
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction)

    expect(nextFunction).toHaveBeenCalled()
    expect(consoleSpy).toHaveBeenCalled()

    consoleSpy.mockRestore()
  })
})
