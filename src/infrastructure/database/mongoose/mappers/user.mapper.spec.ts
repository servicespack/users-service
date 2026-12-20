import { describe, expect, it } from 'vitest'
import { User } from '../../../../domain/entities/user.entity'
import { UserMapper } from './user.mapper'

describe(UserMapper.name, () => {
  describe('toDomain', () => {
    it('should map a full document to domain entity', () => {
      const now = new Date()
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000)
      const doc = {
        id: 'doc-id',
        _id: 'obj-id',
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
        isEmailVerified: true,
        emailVerificationKey: 'key',
        roles: ['admin', 'user'],
        passwordResetToken: 'reset-token',
        passwordResetExpiresAt: expiresAt,
        magicLoginToken: 'magic-token',
        magicLoginExpiresAt: expiresAt,
        createdAt: now,
        updatedAt: now,
      } as any

      const user = UserMapper.toDomain(doc)

      expect(user).toBeInstanceOf(User)
      expect(user.id).toBe('doc-id')
      expect(user.name).toBe('John')
      expect(user.email).toBe('john@example.com')
      expect(user.username).toBe('john')
      expect(user.password).toBe('hashed')
      expect(user.isEmailVerified).toBe(true)
      expect(user.emailVerificationKey).toBe('key')
      expect(user.roles).toEqual(['admin', 'user'])
      expect(user.passwordResetToken).toBe('reset-token')
      expect(user.passwordResetExpiresAt).toBe(expiresAt)
      expect(user.magicLoginToken).toBe('magic-token')
      expect(user.magicLoginExpiresAt).toBe(expiresAt)
      expect(user.createdAt).toBe(now)
      expect(user.updatedAt).toBe(now)
    })

    it('should use _id.toString() when id is not available', () => {
      const doc = {
        _id: { toString: () => 'from-_id' },
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
        isEmailVerified: false,
        emailVerificationKey: '',
        roles: ['user'],
      } as any

      const user = UserMapper.toDomain(doc)
      expect(user.id).toBe('from-_id')
    })

    it('should map null/undefined optional fields to undefined', () => {
      const doc = {
        id: 'id',
        _id: 'id',
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
        isEmailVerified: false,
        emailVerificationKey: '',
        roles: ['user'],
        passwordResetToken: null,
        passwordResetExpiresAt: null,
        magicLoginToken: null,
        magicLoginExpiresAt: null,
      } as any

      const user = UserMapper.toDomain(doc)

      expect(user.passwordResetToken).toBeUndefined()
      expect(user.passwordResetExpiresAt).toBeUndefined()
      expect(user.magicLoginToken).toBeUndefined()
      expect(user.magicLoginExpiresAt).toBeUndefined()
    })
  })

  describe('toPersistence', () => {
    it('should map domain entity to persistence object', () => {
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000)
      const user = new User({
        id: 'u1',
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
        isEmailVerified: true,
        emailVerificationKey: 'key',
        roles: ['admin'],
        passwordResetToken: 'reset-token',
        passwordResetExpiresAt: expiresAt,
        magicLoginToken: 'magic-token',
        magicLoginExpiresAt: expiresAt,
      })

      const persistence = UserMapper.toPersistence(user)

      expect(persistence).toEqual({
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
        isEmailVerified: true,
        emailVerificationKey: 'key',
        roles: ['admin'],
        passwordResetToken: 'reset-token',
        passwordResetExpiresAt: expiresAt,
        magicLoginToken: 'magic-token',
        magicLoginExpiresAt: expiresAt,
      })
    })

    it('should map undefined optional fields as undefined', () => {
      const user = new User({
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
      })

      const persistence = UserMapper.toPersistence(user)

      expect(persistence.passwordResetToken).toBeUndefined()
      expect(persistence.passwordResetExpiresAt).toBeUndefined()
      expect(persistence.magicLoginToken).toBeUndefined()
      expect(persistence.magicLoginExpiresAt).toBeUndefined()
    })
  })
})
