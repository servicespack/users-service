import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('configuration', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('should use default values when environment variables are not set', async () => {
    const originalEnv = process.env
    process.env = {}

    const { configuration } = await import('../src/config')

    expect(configuration.environment).toBe('development')
    expect(configuration.database.uri).toBe('mongodb://localhost:27017/users-service')
    expect(configuration.servers.http.port).toBe('3000')
    expect(configuration.servers.grpc.port).toBe('50051')
    expect(configuration.notifications.url).toBe('http://localhost:3001')
    expect(configuration.auth.magicLinkExpiration).toBe('15')
    expect(configuration.auth.magicLinkLoginUrl).toBe('https://servicespack.com/login')
    expect(configuration.auth.resetPasswordUrl).toBe('https://servicespack.com/reset-password')
    expect(configuration.rateLimit.login.max).toBe(5)
    expect(configuration.rateLimit.login.windowMs).toBe(900000)
    expect(configuration.rateLimit.createUser.max).toBe(3)
    expect(configuration.rateLimit.createUser.windowMs).toBe(3600000)
    expect(configuration.rateLimit.updatePassword.max).toBe(5)
    expect(configuration.rateLimit.updatePassword.windowMs).toBe(900000)
    expect(configuration.rateLimit.verification.max).toBe(5)
    expect(configuration.rateLimit.verification.windowMs).toBe(900000)

    process.env = originalEnv
  })
})
