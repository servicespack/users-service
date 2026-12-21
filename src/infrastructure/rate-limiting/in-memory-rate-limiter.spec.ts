import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRateLimiter, InMemoryRateLimiter } from './in-memory-rate-limiter'

describe(InMemoryRateLimiter.name, () => {
  let limiter: InMemoryRateLimiter
  let nowSpy: ReturnType<typeof vi.spyOn>
  let currentTime: number

  beforeEach(() => {
    currentTime = Date.now()
    nowSpy = vi.spyOn(Date, 'now').mockImplementation(() => currentTime)
    limiter = new InMemoryRateLimiter(3, 1000) // max: 3, windowMs: 1000ms
  })

  afterEach(() => {
    nowSpy.mockRestore()
  })

  function advanceTime(ms: number) {
    currentTime += ms
  }

  it('should allow hits within the limit', async () => {
    const result1 = await limiter.hit('key1')
    expect(result1.success).toBe(true)
    expect(result1.limit).toBe(3)
    expect(result1.remaining).toBe(2)

    const result2 = await limiter.hit('key1')
    expect(result2.success).toBe(true)
    expect(result2.remaining).toBe(1)

    const result3 = await limiter.hit('key1')
    expect(result3.success).toBe(true)
    expect(result3.remaining).toBe(0)
  })

  it('should block hits after reaching the limit', async () => {
    await limiter.hit('key1')
    await limiter.hit('key1')
    await limiter.hit('key1')

    const result = await limiter.hit('key1')
    expect(result.success).toBe(false)
    expect(result.limit).toBe(3)
    expect(result.remaining).toBe(0)
  })

  it('should track different keys independently', async () => {
    await limiter.hit('key1')
    await limiter.hit('key1')
    await limiter.hit('key1')

    const result1 = await limiter.hit('key2')
    expect(result1.success).toBe(true)
    expect(result1.remaining).toBe(2)
  })

  it('should reset the window after it expires', async () => {
    await limiter.hit('key1')
    await limiter.hit('key1')
    await limiter.hit('key1')

    const blockedResult = await limiter.hit('key1')
    expect(blockedResult.success).toBe(false)

    // Advance time past the window
    advanceTime(1001)

    const result = await limiter.hit('key1')
    expect(result.success).toBe(true)
    expect(result.remaining).toBe(2)
  })

  it('should use sliding window correctly', async () => {
    // First hit at time 0
    await limiter.hit('key1')
    // timestamps = [currentTime]

    // Advance 500ms
    advanceTime(500)

    // Second hit at time 500
    await limiter.hit('key1')
    // windowStart = currentTime+500 - 1000 = currentTime - 500
    // filter ts > currentTime-500: [currentTime, currentTime+500] (both pass)
    // timestamps = [currentTime, currentTime+500]

    // Advance another 500ms (total 1000ms)
    advanceTime(500)
    // now at currentTime + 1000

    // Third hit at time +1000
    // windowStart = (currentTime+1000) - 1000 = currentTime
    // filter ts > currentTime: the first hit at exactly currentTime is NOT > currentTime
    // So only the second hit at currentTime+500 passes
    await limiter.hit('key1')
    // timestamps = [currentTime+500, currentTime+1000]

    // Fourth hit at same time
    await limiter.hit('key1')
    // timestamps = [currentTime+500, currentTime+1000, currentTime+1000]

    // Fifth hit should be blocked (3 hits in window)
    const blockedResult = await limiter.hit('key1')
    expect(blockedResult.success).toBe(false)

    // Need to advance past the oldest timestamp in the window to expire it
    // The oldest timestamp is currentTime+500, windowMs is 1000
    // For currentTime+500 to expire: now > currentTime+500+1000 = currentTime+1500
    advanceTime(500)
    // now at currentTime + 1501

    // Now the timestamp at currentTime+500 has expired
    // Remaining: [currentTime+1000, currentTime+1000] (2 in window)
    const result = await limiter.hit('key1')
    expect(result.success).toBe(true)
    expect(result.remaining).toBe(0)
  })

  it('should calculate reset time correctly', async () => {
    const result = await limiter.hit('key1')

    // Reset time should be now + windowMs (in seconds)
    expect(result.resetTime).toBe(Math.ceil((currentTime + 1000) / 1000))
  })

  it('should reset a key', async () => {
    await limiter.hit('key1')
    await limiter.hit('key1')
    await limiter.hit('key1')

    await limiter.reset('key1')

    const result = await limiter.hit('key1')
    expect(result.success).toBe(true)
    expect(result.remaining).toBe(2)
  })

  it('should reset all keys', async () => {
    await limiter.hit('key1')
    await limiter.hit('key1')
    await limiter.hit('key2')
    await limiter.hit('key2')

    await limiter.resetAll()

    const result1 = await limiter.hit('key1')
    expect(result1.success).toBe(true)
    expect(result1.remaining).toBe(2)

    const result2 = await limiter.hit('key2')
    expect(result2.success).toBe(true)
    expect(result2.remaining).toBe(2)
  })
})

describe('createRateLimiter', () => {
  it('should create an InMemoryRateLimiter with the given options', async () => {
    const limiter = createRateLimiter({ max: 2, windowMs: 500 })

    const result1 = await limiter.hit('key')
    expect(result1.success).toBe(true)
    expect(result1.limit).toBe(2)

    const result2 = await limiter.hit('key')
    expect(result2.success).toBe(true)

    const result3 = await limiter.hit('key')
    expect(result3.success).toBe(false)
  })
})
