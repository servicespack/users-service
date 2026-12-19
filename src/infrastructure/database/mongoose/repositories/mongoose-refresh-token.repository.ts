import type { Model } from 'mongoose'
import type { IRefreshTokenRepository } from '../../../../domain/repositories/refresh-token.repository.interface'
import type { IRefreshTokenDocument } from '../models/refresh-token.model'
import { RefreshToken } from '../../../../domain/entities/refresh-token.entity'
import { RefreshTokenMapper } from '../mappers/refresh-token.mapper'

export class MongooseRefreshTokenRepository implements IRefreshTokenRepository {
  constructor(private readonly model: Model<IRefreshTokenDocument>) {}

  async create(refreshToken: RefreshToken): Promise<void> {
    const data = RefreshTokenMapper.toPersistence(refreshToken)
    await this.model.create(data)
  }

  async findByToken(token: string): Promise<RefreshToken | null> {
    const hashedToken = RefreshToken.hashToken(token)
    const doc = await this.model.findOne({ token: hashedToken })
    if (!doc)
      return null
    return RefreshTokenMapper.toDomain(doc)
  }

  async consumeValid(token: string): Promise<RefreshToken | null> {
    const hashedToken = RefreshToken.hashToken(token)
    const doc = await this.model.findOneAndUpdate(
      {
        token: hashedToken,
        isRevoked: false,
        expiresAt: { $gt: new Date() },
      },
      { $set: { isRevoked: true } },
      { new: true },
    )
    if (!doc)
      return null
    return RefreshTokenMapper.toDomain(doc)
  }

  async update(refreshToken: RefreshToken): Promise<void> {
    if (!refreshToken.id) {
      throw new Error('Cannot update refresh token without ID')
    }
    const data = RefreshTokenMapper.toPersistence(refreshToken)
    await this.model.findByIdAndUpdate(refreshToken.id, data)
  }

  async delete(token: string): Promise<void> {
    const hashedToken = RefreshToken.hashToken(token)
    await this.model.deleteOne({ token: hashedToken })
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.model.updateMany({ userId }, { $set: { isRevoked: true } })
  }
}
