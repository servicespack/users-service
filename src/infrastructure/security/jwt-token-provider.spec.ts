import jwt from 'jsonwebtoken'
import { describe, expect, it, vi } from 'vitest'
import { JwtTokenProvider } from './jwt-token-provider'

vi.mock('../../config', () => ({
  configuration: {
    auth: {
      jwtSecret: 'test-secret',
      jwtExpiration: '30',
    },
  },
}))

describe(JwtTokenProvider.name, () => {
  it('should generate a valid JWT token', () => {
    const provider = new JwtTokenProvider('my-secret', 30)
    const payload = { sub: 'user-1', roles: ['admin'] }

    const token = provider.generate(payload)

    expect(token).toBeDefined()
    expect(typeof token).toBe('string')

    const decoded = jwt.verify(token, 'my-secret') as any
    expect(decoded.sub).toBe('user-1')
    expect(decoded.roles).toEqual(['admin'])
  })

  it('should use expiration in seconds (minutes * 60)', () => {
    const provider = new JwtTokenProvider('my-secret', 5)
    const payload = { sub: 'user-1', roles: [] }

    const token = provider.generate(payload)
    const decoded = jwt.verify(token, 'my-secret') as any

    const expectedExp = Math.floor(Date.now() / 1000) + 5 * 60
    expect(decoded.exp).toBeGreaterThanOrEqual(expectedExp - 2)
    expect(decoded.exp).toBeLessThanOrEqual(expectedExp + 2)
  })

  it('should use default secret and expiration from configuration', () => {
    const provider = new JwtTokenProvider()
    const payload = { sub: 'user-1', roles: ['user'] }

    const token = provider.generate(payload)
    const decoded = jwt.verify(token, 'test-secret') as any

    expect(decoded.sub).toBe('user-1')
    expect(decoded.roles).toEqual(['user'])
  })
})
