import { describe, expect, it, vi } from 'vitest'
import { RefreshToken } from '../../../../domain/entities/refresh-token.entity'
import { MongooseRefreshTokenRepository } from './mongoose-refresh-token.repository'

describe(MongooseRefreshTokenRepository.name, () => {
  describe('create', () => {
    it('should persist a refresh token via model.create', async () => {
      const mockModel = {
        create: vi.fn().mockResolvedValue({}),
      } as any
      const repository = new MongooseRefreshTokenRepository(mockModel)
      const entity = new RefreshToken({
        token: 'hashed-token',
        userId: 'user-1',
        expiresAt: new Date(Date.now() + 86400000),
      })

      await repository.create(entity)

      expect(mockModel.create).toHaveBeenCalledWith({
        token: 'hashed-token',
        userId: 'user-1',
        expiresAt: entity.expiresAt,
        isRevoked: false,
      })
    })
  })

  describe('findByToken', () => {
    it('should return null when token is not found', async () => {
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(null),
      } as any
      const repository = new MongooseRefreshTokenRepository(mockModel)

      const result = await repository.findByToken('unknown-token')

      expect(result).toBeNull()
      expect(mockModel.findOne).toHaveBeenCalledWith({ token: RefreshToken.hashToken('unknown-token') })
    })

    it('should return domain entity when token is found', async () => {
      const mockDoc = {
        _id: 'doc-id',
        token: RefreshToken.hashToken('valid-token'),
        userId: 'user-1',
        expiresAt: new Date(Date.now() + 86400000),
        isRevoked: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(mockDoc),
      } as any
      const repository = new MongooseRefreshTokenRepository(mockModel)

      const result = await repository.findByToken('valid-token')

      expect(result).toBeInstanceOf(RefreshToken)
      expect(result?.userId).toBe('user-1')
      expect(mockModel.findOne).toHaveBeenCalledWith({ token: RefreshToken.hashToken('valid-token') })
    })
  })

  describe('consumeValid', () => {
    it('should return null when no valid token found', async () => {
      const mockModel = {
        findOneAndUpdate: vi.fn().mockResolvedValue(null),
      } as any
      const repository = new MongooseRefreshTokenRepository(mockModel)

      const result = await repository.consumeValid('invalid-token')

      expect(result).toBeNull()
    })

    it('should find, revoke and return the domain entity when token is valid', async () => {
      const hashedToken = RefreshToken.hashToken('valid-token')
      const mockDoc = {
        _id: 'doc-id',
        token: hashedToken,
        userId: 'user-1',
        expiresAt: new Date(Date.now() + 86400000),
        isRevoked: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      const mockModel = {
        findOneAndUpdate: vi.fn().mockResolvedValue(mockDoc),
      } as any
      const repository = new MongooseRefreshTokenRepository(mockModel)

      const result = await repository.consumeValid('valid-token')

      expect(result).toBeInstanceOf(RefreshToken)
      expect(result?.isRevoked).toBe(true)
      expect(mockModel.findOneAndUpdate).toHaveBeenCalledWith(
        {
          token: hashedToken,
          isRevoked: false,
          expiresAt: { $gt: expect.any(Date) },
        },
        { $set: { isRevoked: true } },
        { new: true },
      )
    })
  })

  describe('update', () => {
    it('should throw when refresh token has no id', async () => {
      const mockModel = {} as any
      const repository = new MongooseRefreshTokenRepository(mockModel)
      const entity = new RefreshToken({
        token: 'token',
        userId: 'user-1',
        expiresAt: new Date(),
      })

      await expect(repository.update(entity)).rejects.toThrow('Cannot update refresh token without ID')
    })

    it('should persist updated entity via findByIdAndUpdate', async () => {
      const mockModel = {
        findByIdAndUpdate: vi.fn().mockResolvedValue({}),
      } as any
      const repository = new MongooseRefreshTokenRepository(mockModel)
      const entity = new RefreshToken({
        id: 'token-id',
        token: 'hashed-token',
        userId: 'user-1',
        expiresAt: new Date(),
        isRevoked: true,
      })

      await repository.update(entity)

      expect(mockModel.findByIdAndUpdate).toHaveBeenCalledWith('token-id', expect.objectContaining({
        token: 'hashed-token',
        userId: 'user-1',
        isRevoked: true,
      }))
    })
  })

  describe('delete', () => {
    it('should delete by hashed token', async () => {
      const mockModel = {
        deleteOne: vi.fn().mockResolvedValue({ deletedCount: 1 }),
      } as any
      const repository = new MongooseRefreshTokenRepository(mockModel)

      await repository.delete('some-token')

      expect(mockModel.deleteOne).toHaveBeenCalledWith({ token: RefreshToken.hashToken('some-token') })
    })
  })

  describe('revokeAllForUser', () => {
    it('should update all tokens for the user to revoked', async () => {
      const mockModel = {
        updateMany: vi.fn().mockResolvedValue({ modifiedCount: 3 }),
      } as any
      const repository = new MongooseRefreshTokenRepository(mockModel)

      await repository.revokeAllForUser('user-1')

      expect(mockModel.updateMany).toHaveBeenCalledWith(
        { userId: 'user-1' },
        { $set: { isRevoked: true } },
      )
    })
  })
})
