import type { Response } from 'express'
import { describe, expect, it, vi } from 'vitest'
import {
  DomainError,
  EmailAlreadyVerifiedError,
  InvalidCredentialsError,
  InvalidMagicLoginTokenError,
  InvalidPasswordError,
  InvalidSearchQueryError,
  InvalidTokenError,
  MagicLoginTokenExpiredError,
  UserNotFoundError,
  WrongVerificationKeyError,
} from '../../domain/errors'
import { handleHttpError } from './http-error.helper'

function mockResponse(): Response {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  } as unknown as Response
  return res
}

describe('handleHttpError', () => {
  it('should return 404 for UserNotFoundError', () => {
    const res = mockResponse()
    handleHttpError(new UserNotFoundError(), res)

    expect(res.status).toHaveBeenCalledWith(404)
    expect(res.json).toHaveBeenCalledWith({ error: expect.any(String) })
  })

  it('should return 401 for InvalidCredentialsError', () => {
    const res = mockResponse()
    handleHttpError(new InvalidCredentialsError(), res)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith({ error: expect.any(String) })
  })

  it('should return 401 for InvalidMagicLoginTokenError', () => {
    const res = mockResponse()
    handleHttpError(new InvalidMagicLoginTokenError(), res)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith({ error: expect.any(String) })
  })

  it('should return 401 for MagicLoginTokenExpiredError', () => {
    const res = mockResponse()
    handleHttpError(new MagicLoginTokenExpiredError(), res)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith({ error: 'Magic login token has expired' })
  })

  it('should return 401 for InvalidPasswordError', () => {
    const res = mockResponse()
    handleHttpError(new InvalidPasswordError(), res)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid password' })
  })

  it('should return 401 for WrongVerificationKeyError', () => {
    const res = mockResponse()
    handleHttpError(new WrongVerificationKeyError(), res)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith({ error: expect.any(String) })
  })

  it('should return 401 for InvalidTokenError', () => {
    const res = mockResponse()
    handleHttpError(new InvalidTokenError(), res)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid token' })
  })

  it('should return 400 for EmailAlreadyVerifiedError', () => {
    const res = mockResponse()
    handleHttpError(new EmailAlreadyVerifiedError(), res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith({ error: expect.any(String) })
  })

  it('should return 400 for InvalidSearchQueryError', () => {
    const res = mockResponse()
    handleHttpError(new InvalidSearchQueryError(), res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid search' })
  })

  it('should return 400 for generic DomainError', () => {
    const res = mockResponse()
    class CustomDomainError extends DomainError {
      constructor() { super('Custom domain error') }
    }
    handleHttpError(new CustomDomainError(), res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith({ error: 'Custom domain error' })
  })

  it('should rethrow non-domain errors', () => {
    const res = mockResponse()
    const error = new Error('Unknown error')

    expect(() => handleHttpError(error, res)).toThrow('Unknown error')
  })
})
