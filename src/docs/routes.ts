import type { RouteDefinition } from './generator/types'
import { CreateTokenDto } from '../adapters/dtos/create-token.dto'
import { CreateUserDto } from '../adapters/dtos/create-user.dto'
import { CreateVerificationDto } from '../adapters/dtos/create-verification.dto'
import { ForgotPasswordDto } from '../adapters/dtos/forgot-password.dto'
import { LoginWithMagicLinkDto } from '../adapters/dtos/login-with-magic-link.dto'
import { LogoutDto } from '../adapters/dtos/logout.dto'
import { RefreshTokenDto } from '../adapters/dtos/refresh-token.dto'
import { RequestMagicLinkDto } from '../adapters/dtos/request-magic-link.dto'
import { ResetPasswordDto } from '../adapters/dtos/reset-password.dto'
import { UpdateUserPasswordDto } from '../adapters/dtos/update-user-password.dto'
import { UpdateUserDto } from '../adapters/dtos/update-user.dto'
import {
  AuthResponseSchema,
  HealthcheckResponseSchema,
  MessageResponseSchema,
  PaginatedUsersSchema,
  UserSchema,
  VerificationResponseSchema,
} from './schemas'

export const routeDefinitions: RouteDefinition[] = [
  // Healthcheck routes
  {
    method: 'get',
    path: '/healthcheck',
    summary: 'Service healthcheck',
    description: 'Returns the health status of the service, database and external dependencies.',
    responses: {
      200: { description: 'Service is operational.' },
      503: { description: 'Service is unavailable.' },
    },
  },
  {
    method: 'get',
    path: '/api/healthcheck',
    summary: 'Service healthcheck',
    description: 'Returns the health status of the service, database and external dependencies.',
    responses: {
      200: { description: 'Service is operational.' },
      503: { description: 'Service is unavailable.' },
    },
  },
  {
    method: 'get',
    path: '/api',
    summary: 'Service healthcheck',
    description: 'Returns the current operational status of the service.',
    responses: {
      200: {
        description: 'Service is live and operational.',
        schema: HealthcheckResponseSchema,
      },
    },
  },
  // Token routes
  {
    method: 'post',
    path: '/api/tokens',
    summary: 'Authenticate user',
    description: 'Authenticates a user with username (or email) and password, returning a signed JWT token. Rate limited.',
    requestBody: { dto: CreateTokenDto },
    responses: {
      201: {
        description: 'Successfully authenticated. Bearer token returned in the response body.',
        schema: AuthResponseSchema,
      },
      400: {
        description: 'Bad request: validation error or invalid payload.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      401: {
        description: 'Unauthorized: invalid credentials.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      429: {
        description: 'Too many requests: rate limit exceeded. Check `X-RateLimit-*` headers.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  {
    method: 'post',
    path: '/api/auth/refresh-token',
    summary: 'Refresh session',
    description: 'Refreshes an expired access token using a valid refresh token.',
    requestBody: { dto: RefreshTokenDto },
    responses: {
      201: {
        description: 'Successfully refreshed token.',
        schema: AuthResponseSchema,
      },
      401: {
        description: 'Invalid or expired refresh token',
      },
    },
  },
  {
    method: 'post',
    path: '/api/auth/logout',
    summary: 'Logout session',
    description: 'Revokes a refresh token, ending the session.',
    requestBody: { dto: LogoutDto },
    responses: {
      204: { description: 'Successfully logged out.' },
      401: {
        description: 'Unauthorized: invalid or expired refresh token.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  // Password recovery routes
  {
    method: 'post',
    path: '/api/auth/forgot-password',
    summary: 'Request password reset',
    description: 'Initiates password recovery. If the email exists, a password reset link/token is generated.',
    requestBody: { dto: ForgotPasswordDto },
    responses: {
      200: {
        description: 'Success message confirming that if the account exists, instructions were sent.',
        schema: MessageResponseSchema,
      },
      400: {
        description: 'Bad request: validation error or invalid email payload.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  {
    method: 'post',
    path: '/api/auth/reset-password',
    summary: 'Reset password',
    description: 'Resets user password using a valid and non-expired reset token.',
    requestBody: { dto: ResetPasswordDto },
    responses: {
      200: {
        description: 'Password successfully updated.',
        schema: MessageResponseSchema,
      },
      400: {
        description: 'Bad request: invalid or expired reset token, or password too short.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  // Magic link routes
  {
    method: 'post',
    path: '/api/auth/magic-link/request',
    summary: 'Request magic login link',
    description: 'Initiates passwordless login. If the email exists, a magic login link is sent to the user.',
    requestBody: { dto: RequestMagicLinkDto },
    responses: {
      200: {
        description: 'Success message confirming that if the account exists, instructions were sent.',
        schema: MessageResponseSchema,
      },
      400: {
        description: 'Bad request: validation error.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  {
    method: 'post',
    path: '/api/auth/magic-link/login',
    summary: 'Login with magic link',
    description: 'Authenticates a user using a valid magic login token, returning standard JWT access and refresh tokens. Rate limited.',
    requestBody: { dto: LoginWithMagicLinkDto },
    responses: {
      201: {
        description: 'Successfully authenticated. Access token and Refresh token returned.',
        schema: AuthResponseSchema,
      },
      401: {
        description: 'Unauthorized: invalid or expired magic login token.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      429: {
        description: 'Too many requests: rate limit exceeded. Check `X-RateLimit-*` headers.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  // User routes
  {
    method: 'post',
    path: '/api/users',
    summary: 'Create user',
    description: 'Registers a new user account with hashed password and email verification key. Rate limited.',
    requestBody: { dto: CreateUserDto },
    responses: {
      201: {
        description: 'User created successfully.',
        schema: UserSchema,
      },
      400: {
        description: 'Bad request: validation failure.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      409: {
        description: 'Conflict: user with this email or username already exists.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      429: {
        description: 'Too many requests: rate limit exceeded. Check `X-RateLimit-*` headers.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  {
    method: 'get',
    path: '/api/users',
    summary: 'List users',
    description: 'Retrieves a paginated list of users with optional text search. Requires Bearer JWT token.',
    security: true,
    parameters: [
      {
        name: 'search',
        in: 'query',
        description: 'Text search term to match against user name, username, or email.',
        required: false,
        schema: { type: 'string' },
      },
      {
        name: 'page',
        in: 'query',
        description: 'Page number for pagination (1-indexed). Defaults to 1.',
        required: false,
        schema: { type: 'integer', default: 1 },
      },
      {
        name: 'size',
        in: 'query',
        description: 'Page size for pagination. Defaults to 10.',
        required: false,
        schema: { type: 'integer', default: 10 },
      },
      {
        name: 'limit',
        in: 'query',
        description: 'Maximum number of items to return (alias for size).',
        required: false,
        schema: { type: 'integer' },
      },
      {
        name: 'skip',
        in: 'query',
        description: 'Number of items to skip for offset-based pagination.',
        required: false,
        schema: { type: 'integer' },
      },
    ],
    responses: {
      200: {
        description: 'Paginated user list retrieved successfully.',
        schema: PaginatedUsersSchema,
      },
      400: {
        description: 'Bad request: unsafe regex or invalid query parameter.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      401: {
        description: 'Unauthorized: missing or invalid Bearer token.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  {
    method: 'get',
    path: '/api/users/{id}',
    summary: 'Get user by ID',
    description: 'Retrieves user details by their unique identifier. Requires Bearer JWT token.',
    security: true,
    parameters: [
      {
        name: 'id',
        in: 'path',
        description: 'Unique identifier of the user (MongoDB ObjectId).',
        required: true,
        schema: { type: 'string', example: '60d0fe4f5311236168a109ca' },
      },
    ],
    responses: {
      200: {
        description: 'User details retrieved successfully.',
        schema: UserSchema,
      },
      401: {
        description: 'Unauthorized: missing or invalid Bearer token.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      404: {
        description: 'Not found: user does not exist.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  {
    method: 'patch',
    path: '/api/users/{id}',
    summary: 'Update user profile',
    description: 'Updates specified fields (name, email, username) of an existing user. Can only be performed by the account owner.',
    security: true,
    parameters: [
      {
        name: 'id',
        in: 'path',
        description: 'Unique identifier of the user.',
        required: true,
        schema: { type: 'string', example: '60d0fe4f5311236168a109ca' },
      },
    ],
    requestBody: { dto: UpdateUserDto },
    responses: {
      200: {
        description: 'User updated successfully.',
        schema: UserSchema,
      },
      400: {
        description: 'Bad request: validation failure.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      401: {
        description: 'Unauthorized: invalid token or token does not match user ID (only the owner can update).',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      404: {
        description: 'Not found: user does not exist.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      409: {
        description: 'Conflict: username or email is already taken.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  {
    method: 'delete',
    path: '/api/users/{id}',
    summary: 'Delete user',
    description: 'Deletes a user account. Can only be performed by the account owner.',
    security: true,
    parameters: [
      {
        name: 'id',
        in: 'path',
        description: 'Unique identifier of the user.',
        required: true,
        schema: { type: 'string', example: '60d0fe4f5311236168a109ca' },
      },
    ],
    responses: {
      204: { description: 'User deleted successfully. No content returned.' },
      401: {
        description: 'Unauthorized: invalid token or token does not match user ID.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      404: {
        description: 'Not found: user does not exist.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  {
    method: 'put',
    path: '/api/users/{id}/password',
    summary: 'Update user password',
    description: 'Updates the password for a user after verifying their current password. Can only be performed by the account owner. Rate limited.',
    security: true,
    parameters: [
      {
        name: 'id',
        in: 'path',
        description: 'Unique identifier of the user.',
        required: true,
        schema: { type: 'string', example: '60d0fe4f5311236168a109ca' },
      },
    ],
    requestBody: { dto: UpdateUserPasswordDto },
    responses: {
      200: {
        description: 'Password updated successfully.',
        schema: MessageResponseSchema,
      },
      400: {
        description: 'Bad request: validation failure.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      401: {
        description: 'Unauthorized: invalid token, wrong current password, or not the account owner.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      404: {
        description: 'Not found: user does not exist.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      429: {
        description: 'Too many requests: rate limit exceeded. Check `X-RateLimit-*` headers.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  // Verification routes
  {
    method: 'post',
    path: '/api/verifications',
    summary: 'Verify user email',
    description: 'Validates and verifies a user email address using the verification key generated during creation. Rate limited.',
    requestBody: { dto: CreateVerificationDto },
    responses: {
      201: {
        description: 'Email verified successfully.',
        schema: VerificationResponseSchema,
      },
      400: {
        description: 'Bad request: validation error or email already verified.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      401: {
        description: 'Unauthorized: wrong verification key.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      404: {
        description: 'Not found: user does not exist.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
      429: {
        description: 'Too many requests: rate limit exceeded. Check `X-RateLimit-*` headers.',
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
]
