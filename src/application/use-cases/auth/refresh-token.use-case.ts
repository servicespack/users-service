import type { IRefreshTokenRepository } from '../../../domain/repositories/refresh-token.repository.interface'
import type { IUserRepository } from '../../../domain/repositories/user.repository.interface'
import type { ITokenProvider } from '../../ports/token-provider.port'
import { RefreshToken } from '../../../domain/entities/refresh-token.entity'
import { InvalidTokenError } from '../../../domain/errors'

export interface RefreshTokenRequest {
  refreshToken: string
}

export interface RefreshTokenResponse {
  accessToken: string
  refreshToken: string
}

export class RefreshTokenUseCase {
  constructor(
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly tokenProvider: ITokenProvider,
    private readonly userRepository?: IUserRepository,
  ) {}

  async execute(request: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    const existingToken = await this.refreshTokenRepository.findByToken(request.refreshToken)

    if (!existingToken || !existingToken.isValid()) {
      throw new InvalidTokenError()
    }

    const userId = existingToken.userId

    const user = this.userRepository ? await this.userRepository.findById(userId) : null

    if (this.userRepository && !user) {
      throw new InvalidTokenError()
    }

    const accessToken = this.tokenProvider.generate({
      iss: 'users-service',
      sub: userId,
      ...(user ? { roles: user.roles } : {}),
    })

    const { token: newRefreshTokenString, entity: newRefreshToken } = RefreshToken.create(userId)

    await this.refreshTokenRepository.create(newRefreshToken)

    const consumed = await this.refreshTokenRepository.consumeValid(request.refreshToken)

    if (!consumed) {
      await this.refreshTokenRepository.delete(newRefreshTokenString)
      throw new InvalidTokenError()
    }

    return { accessToken, refreshToken: newRefreshTokenString }
  }
}
