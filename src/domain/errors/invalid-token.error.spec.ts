import { describe, expect, it } from 'vitest'
import { InvalidTokenError } from './invalid-token.error'

describe(InvalidTokenError.name, () => {
  it('should create an error with name InvalidTokenError', () => {
    const error = new InvalidTokenError()

    expect(error.name).toBe('InvalidTokenError')
    expect(error.message).toBe('Invalid token')
    expect(error).toBeInstanceOf(Error)
  })
})
