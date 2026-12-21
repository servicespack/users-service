import { describe, expect, it } from 'vitest'
import { RateLimitExceededError } from './rate-limit-exceeded.error'

describe(RateLimitExceededError.name, () => {
  it('should create an error with name RateLimitExceededError', () => {
    const error = new RateLimitExceededError()

    expect(error.name).toBe('RateLimitExceededError')
    expect(error.message).toBe('Rate limit exceeded')
    expect(error).toBeInstanceOf(Error)
  })
})
