import type { IRefreshTokenRepository } from '../../../domain/repositories/refresh-token.repository.interface'
import type { IUserRepository } from '../../../domain/repositories/user.repository.interface'
import type {
  LoginWithMagicLinkRequest,
  LoginWithMagicLinkResponse,
} from '../../dtos/login-with-magic-link.model'
import type { ITokenProvider } from '../../ports/token-provider.port'
import { RefreshToken } from '../../../domain/entities/refresh-token.entity'
import { InvalidMagicLoginTokenError, MagicLoginTokenExpiredError } from '../../../domain/errors'

export class LoginWithMagicLinkUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly tokenProvider: ITokenProvider,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
  ) {}

  async execute(request: LoginWithMagicLinkRequest): Promise<LoginWithMagicLinkResponse> {
    const user = await this.userRepository.findByMagicLoginToken(request.token)

    if (user === null || !user.id) {
      throw new InvalidMagicLoginTokenError()
    }

    if (!user.magicLoginExpiresAt || user.magicLoginExpiresAt < new Date()) {
      throw new MagicLoginTokenExpiredError()
    }

    const accessToken = this.tokenProvider.generate({
      iss: 'users-service',
      sub: user.id,
      roles: user.roles,
    })

    const { token: refreshTokenString, entity: refreshToken } = RefreshToken.create(user.id)

    await this.refreshTokenRepository.create(refreshToken)

    const consumedUser = await this.userRepository.consumeMagicLoginToken(request.token)

    if (consumedUser === null) {
      await this.refreshTokenRepository.delete(refreshTokenString)
      throw new InvalidMagicLoginTokenError()
    }

    return { accessToken, refreshToken: refreshTokenString }
  }
}
