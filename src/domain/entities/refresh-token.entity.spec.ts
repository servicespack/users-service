import { describe, expect, it } from 'vitest'
import { RefreshToken } from './refresh-token.entity'

describe(RefreshToken.name, () => {
  describe('create', () => {
    it('should create a new refresh token with random token string', () => {
      const result = RefreshToken.create('user-123')

      expect(result.token).toBeDefined()
      expect(result.token).toBeTypeOf('string')
      expect(result.token).toHaveLength(80)
    })

    it('should create a refresh token entity with correct userId and expiration', () => {
      const before = new Date()
      const result = RefreshToken.create('user-456')
      const after = new Date()

      expect(result.entity.userId).toBe('user-456')
      expect(result.entity.token).toBe(RefreshToken.hashToken(result.token))
      expect(result.entity.token).not.toBe(result.token)
      expect(result.entity.isRevoked).toBe(false)

      const expiresAt = result.entity.expiresAt.getTime()

      const expectedBefore = new Date(before)
      expectedBefore.setDate(expectedBefore.getDate() + 7)
      const expectedAfter = new Date(after)
      expectedAfter.setDate(expectedAfter.getDate() + 7)

      expect(expiresAt).toBeGreaterThanOrEqual(expectedBefore.getTime())
      expect(expiresAt).toBeLessThanOrEqual(expectedAfter.getTime())
    })

    it('should generate unique tokens on each call', () => {
      const result1 = RefreshToken.create('user-1')
      const result2 = RefreshToken.create('user-1')

      expect(result1.token).not.toBe(result2.token)
    })
  })

  describe('hashToken', () => {
    it('should return a SHA-256 hex digest of the input', () => {
      const hash = RefreshToken.hashToken('test-token')

      expect(hash).toBeTypeOf('string')
      expect(hash).toHaveLength(64)
    })

    it('should return the same hash for the same input', () => {
      const hash1 = RefreshToken.hashToken('same-input')
      const hash2 = RefreshToken.hashToken('same-input')

      expect(hash1).toBe(hash2)
    })

    it('should return different hashes for different inputs', () => {
      const hash1 = RefreshToken.hashToken('input-a')
      const hash2 = RefreshToken.hashToken('input-b')

      expect(hash1).not.toBe(hash2)
    })
  })

  describe('isValid', () => {
    it('should return true when not revoked and not expired', () => {
      const refreshToken = new RefreshToken({
        token: 'valid-token',
        userId: 'user-1',
        expiresAt: new Date(Date.now() + 1000),
      })

      expect(refreshToken.isValid()).toBe(true)
    })

    it('should return false when revoked', () => {
      const refreshToken = new RefreshToken({
        token: 'revoked-token',
        userId: 'user-1',
        expiresAt: new Date(Date.now() + 1000),
        isRevoked: true,
      })

      expect(refreshToken.isValid()).toBe(false)
    })

    it('should return false when expired', () => {
      const refreshToken = new RefreshToken({
        token: 'expired-token',
        userId: 'user-1',
        expiresAt: new Date(Date.now() - 1000),
      })

      expect(refreshToken.isValid()).toBe(false)
    })

    it('should return false when expiresAt equals now (boundary)', () => {
      const now = new Date()
      const refreshToken = new RefreshToken({
        token: 'boundary-token',
        userId: 'user-1',
        expiresAt: now,
      })

      expect(refreshToken.isValid()).toBe(false)
    })
  })

  describe('revoke', () => {
    it('should mark the token as revoked', () => {
      const refreshToken = new RefreshToken({
        token: 'token',
        userId: 'user-1',
        expiresAt: new Date(Date.now() + 1000),
      })

      expect(refreshToken.isRevoked).toBe(false)

      refreshToken.revoke()

      expect(refreshToken.isRevoked).toBe(true)
    })
  })
})
