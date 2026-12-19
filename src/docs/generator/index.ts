import type { OpenAPIV3 } from 'openapi-types'
import { CreateTokenDto } from '../../adapters/dtos/create-token.dto'
import { CreateUserDto } from '../../adapters/dtos/create-user.dto'
import { CreateVerificationDto } from '../../adapters/dtos/create-verification.dto'
import { ForgotPasswordDto } from '../../adapters/dtos/forgot-password.dto'
import { LoginWithMagicLinkDto } from '../../adapters/dtos/login-with-magic-link.dto'
import { LogoutDto } from '../../adapters/dtos/logout.dto'
import { RefreshTokenDto } from '../../adapters/dtos/refresh-token.dto'
import { RequestMagicLinkDto } from '../../adapters/dtos/request-magic-link.dto'
import { ResetPasswordDto } from '../../adapters/dtos/reset-password.dto'
import { UpdateUserPasswordDto } from '../../adapters/dtos/update-user-password.dto'
import { UpdateUserDto } from '../../adapters/dtos/update-user.dto'
import { routeDefinitions } from '../routes'
import {
  ErrorResponseSchema,
  UserSchema,
} from '../schemas'
import { buildPaths } from './path-builder'
import { buildSchema } from './schema-builder'

/**
 * Gera a especificação OpenAPI dinâmica a partir dos DTOs e definições de rotas
 */
export function buildSwaggerSpec(): OpenAPIV3.Document {
  // Build DTO schemas
  const dtoSchemas: Record<string, OpenAPIV3.SchemaObject> = {
    CreateUserDto: buildSchema(CreateUserDto),
    UpdateUserDto: buildSchema(UpdateUserDto),
    CreateTokenDto: buildSchema(CreateTokenDto),
    RefreshTokenDto: buildSchema(RefreshTokenDto),
    LogoutDto: buildSchema(LogoutDto),
    CreateVerificationDto: buildSchema(CreateVerificationDto),
    UpdateUserPasswordDto: buildSchema(UpdateUserPasswordDto),
    ForgotPasswordDto: buildSchema(ForgotPasswordDto),
    ResetPasswordDto: buildSchema(ResetPasswordDto),
    RequestMagicLinkDto: buildSchema(RequestMagicLinkDto),
    LoginWithMagicLinkDto: buildSchema(LoginWithMagicLinkDto),
  }

  // Build paths
  const paths = buildPaths(routeDefinitions)

  // Merge all schemas
  const schemas: Record<string, OpenAPIV3.SchemaObject> = {
    ...dtoSchemas,
    User: UserSchema,
    ErrorResponse: ErrorResponseSchema,
  }

  return {
    openapi: '3.0.0',
    info: {
      title: 'Users Service API',
      description: 'Microservice dedicated to user management, authentication, credential verification, and security.',
      version: '6.0.0',
    },
    servers: [
      {
        url: '/',
        description: 'Current server environment',
      },
    ],
    paths,
    components: {
      schemas,
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT Bearer token in format: Bearer <token>',
        },
      },
    },
  }
}
