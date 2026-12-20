import { describe, expect, it } from 'vitest'
import { buildSwaggerSpec } from './index'
import 'reflect-metadata'

describe('buildSwaggerSpec', () => {
  it('should return a valid OpenAPI 3.0 document', () => {
    const spec = buildSwaggerSpec()

    expect(spec.openapi).toBe('3.0.0')
    expect(spec.info.title).toBe('Users Service API')
    expect(spec.info.description).toBe('Microservice dedicated to user management, authentication, credential verification, and security.')
    expect(spec.info.version).toBe('6.0.0')
  })

  it('should define servers', () => {
    const spec = buildSwaggerSpec()

    expect(spec.servers).toBeDefined()
    expect(spec.servers).toHaveLength(1)
    expect(spec.servers?.[0].url).toBe('/')
    expect(spec.servers?.[0].description).toBe('Current server environment')
  })

  it('should define paths', () => {
    const spec = buildSwaggerSpec()

    expect(spec.paths).toBeDefined()
    expect(Object.keys(spec.paths!).length).toBeGreaterThan(0)
  })

  it('should define components with DTO schemas', () => {
    const spec = buildSwaggerSpec()

    expect(spec.components).toBeDefined()
    expect(spec.components?.schemas).toBeDefined()
    expect(spec.components?.schemas?.CreateUserDto).toBeDefined()
    expect(spec.components?.schemas?.UpdateUserDto).toBeDefined()
    expect(spec.components?.schemas?.CreateTokenDto).toBeDefined()
    expect(spec.components?.schemas?.RefreshTokenDto).toBeDefined()
    expect(spec.components?.schemas?.LogoutDto).toBeDefined()
    expect(spec.components?.schemas?.CreateVerificationDto).toBeDefined()
    expect(spec.components?.schemas?.UpdateUserPasswordDto).toBeDefined()
    expect(spec.components?.schemas?.ForgotPasswordDto).toBeDefined()
    expect(spec.components?.schemas?.ResetPasswordDto).toBeDefined()
    expect(spec.components?.schemas?.RequestMagicLinkDto).toBeDefined()
    expect(spec.components?.schemas?.LoginWithMagicLinkDto).toBeDefined()
  })

  it('should include User and ErrorResponse schemas', () => {
    const spec = buildSwaggerSpec()

    expect(spec.components?.schemas?.User).toBeDefined()
    expect(spec.components?.schemas?.ErrorResponse).toBeDefined()
  })

  it('should define bearerAuth security scheme', () => {
    const spec = buildSwaggerSpec()

    expect(spec.components?.securitySchemes).toBeDefined()
    expect(spec.components?.securitySchemes?.bearerAuth).toEqual({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'Enter your JWT Bearer token in format: Bearer <token>',
    })
  })
})
