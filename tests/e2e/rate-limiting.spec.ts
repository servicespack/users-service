import supertest from 'supertest'
import {
  afterAll,
  describe,
  expect,
  it,
} from 'vitest'

import { server } from '../../src/infrastructure/http/server'
import { mockUser } from '../__mocks__/user'

describe('rate-limiting (e2e)', () => {
  afterAll(() => {
    server.close()
  })

  describe('pOST /api/users', () => {
    it('should return 429 when create user rate limit is exceeded', async () => {
      // The default rate limit for create user is 3 per hour
      // Send 3 requests (should succeed)
      for (let i = 0; i < 3; i++) {
        const testUser = mockUser()
        const response = await supertest(server)
          .post('/api/users')
          .send(testUser)

        expect(response.status).toBe(201)
        expect(response.headers['x-ratelimit-limit']).toBe('3')
        expect(response.headers['x-ratelimit-remaining']).toBeDefined()
      }

      // 4th request should be rate limited
      const user = mockUser()
      const response = await supertest(server)
        .post('/api/users')
        .send(user)

      expect(response.status).toBe(429)
      expect(response.body).toEqual({ error: 'Rate limit exceeded' })
      expect(response.headers['x-ratelimit-limit']).toBe('3')
      expect(response.headers['x-ratelimit-remaining']).toBe('0')
      expect(response.headers['x-ratelimit-reset']).toBeDefined()
      expect(response.headers['retry-after']).toBeDefined()
    })
  })

  describe('pOST /api/tokens', () => {
    it('should include rate limit headers in response', async () => {
      const user = mockUser()

      await supertest(server)
        .post('/api/users')
        .send(user)

      const response = await supertest(server)
        .post('/api/tokens')
        .send({
          username: user.username,
          password: user.password,
        })

      expect(response.status).toBe(201)
      expect(response.headers['x-ratelimit-limit']).toBeDefined()
      expect(response.headers['x-ratelimit-remaining']).toBeDefined()
      expect(response.headers['x-ratelimit-reset']).toBeDefined()
    })

    it('should return 429 when login rate limit is exceeded', async () => {
      const user = mockUser()

      await supertest(server)
        .post('/api/users')
        .send(user)

      // Send multiple login attempts (default limit is 5)
      for (let i = 0; i < 5; i++) {
        const response = await supertest(server)
          .post('/api/tokens')
          .send({
            username: user.username,
            password: 'wrong-password',
          })

        // Should get 401 (wrong password) but not 429 yet
        expect(response.status).toBe(401)
        expect(response.headers['x-ratelimit-remaining']).toBeDefined()
      }

      // 6th attempt should be rate limited
      const response = await supertest(server)
        .post('/api/tokens')
        .send({
          username: user.username,
          password: 'wrong-password',
        })

      expect(response.status).toBe(429)
      expect(response.body).toEqual({ error: 'Rate limit exceeded' })
      expect(response.headers['x-ratelimit-remaining']).toBe('0')
      expect(response.headers['retry-after']).toBeDefined()
    })
  })

  describe('pOST /api/verifications', () => {
    it('should include rate limit headers in response', async () => {
      const response = await supertest(server)
        .post('/api/verifications')
        .send({
          email: 'nonexistent@example.com',
          key: 'invalid-key',
        })

      expect(response.headers['x-ratelimit-limit']).toBeDefined()
      expect(response.headers['x-ratelimit-remaining']).toBeDefined()
      expect(response.headers['x-ratelimit-reset']).toBeDefined()
    })
  })

  describe('pUT /api/users/:id/password', () => {
    it('should include rate limit headers in response when authenticated', async () => {
      const user = mockUser()

      await supertest(server)
        .post('/api/users')
        .send(user)

      const tokenResponse = await supertest(server)
        .post('/api/tokens')
        .send({
          username: user.username,
          password: user.password,
        })

      expect(tokenResponse.status).toBe(201)
      const token = tokenResponse.body.Authorization
      expect(token).toBeDefined()

      const response = await supertest(server)
        .put('/api/users/some-id/password')
        .set('Authorization', token)
        .send({
          currentPassword: user.password,
          newPassword: 'new-password-123',
        })

      expect(response.headers['x-ratelimit-limit']).toBeDefined()
      expect(response.headers['x-ratelimit-remaining']).toBeDefined()
      expect(response.headers['x-ratelimit-reset']).toBeDefined()
    })
  })
})
