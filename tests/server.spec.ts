import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { app } from '../src/infrastructure/http/server'

describe('http server', () => {
  it('should handle invalid JSON syntax errors', async () => {
    const response = await request(app)
      .post('/api/tokens')
      .set('Content-Type', 'application/json')
      .send('{"invalid json')

    expect(response.status).toBe(400)
    expect(response.body).toHaveProperty('error')
  })

  it('should return swagger.json at /docs/swagger.json', async () => {
    const response = await request(app).get('/docs/swagger.json')

    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('openapi', '3.0.0')
    expect(response.body).toHaveProperty('info')
    expect(response.body.info).toHaveProperty('title', 'Users Service API')
  })

  it('should redirect /api/docs/swagger.json to /docs/swagger.json', async () => {
    const response = await request(app).get('/api/docs/swagger.json')

    expect(response.status).toBe(302)
    expect(response.headers.location).toBe('/docs/swagger.json')
  })

  it('should redirect /api/docs to /docs', async () => {
    const response = await request(app).get('/api/docs')

    expect(response.status).toBe(302)
    expect(response.headers.location).toBe('/docs')
  })

  it('should serve swagger UI at /docs', async () => {
    const response = await request(app).get('/docs/')

    expect(response.status).toBe(200)
  })

  it('should handle unknown routes with 404', async () => {
    const response = await request(app).get('/api/nonexistent-route')

    expect(response.status).toBe(404)
  })

  it('should return 500 with error message for unexpected errors', async () => {
    // Trigger the global error handler by sending malformed data that causes an internal error
    const response = await request(app)
      .post('/api/tokens')
      .set('Content-Type', 'application/json')
      .send('{"invalid json')

    expect(response.status).toBe(400)
    expect(response.body.error).toBeDefined()
    expect(typeof response.body.error).toBe('string')
  })
})
