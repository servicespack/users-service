import type { RouteDefinition } from './types'
import { describe, expect, it } from 'vitest'
import { buildPaths } from './path-builder'
import 'reflect-metadata'

describe(buildPaths.name, () => {
  it('should build paths from route definitions', () => {
    const routes: RouteDefinition[] = [
      {
        method: 'get',
        path: '/api/users',
        summary: 'List users',
        description: 'Get all users',
        responses: {
          200: { description: 'Success' },
        },
      },
    ]

    const paths = buildPaths(routes)

    expect(paths['/api/users']).toBeDefined()
    expect(paths['/api/users']?.get).toBeDefined()
    expect(paths['/api/users']?.get?.summary).toBe('List users')
    expect(paths['/api/users']?.get?.description).toBe('Get all users')
    expect(paths['/api/users']?.get?.responses?.['200']).toEqual({
      description: 'Success',
    })
  })

  it('should handle security requirements', () => {
    const routes: RouteDefinition[] = [
      {
        method: 'get',
        path: '/api/users',
        summary: 'List users',
        security: true,
        responses: {
          200: { description: 'Success' },
        },
      },
    ]

    const paths = buildPaths(routes)

    expect(paths['/api/users']?.get?.security).toEqual([{ bearerAuth: [] }])
  })

  it('should not add security when security is not set', () => {
    const routes: RouteDefinition[] = [
      {
        method: 'get',
        path: '/api/public',
        summary: 'Public endpoint',
        responses: {
          200: { description: 'Success' },
        },
      },
    ]

    const paths = buildPaths(routes)

    expect(paths['/api/public']?.get?.security).toBeUndefined()
  })

  it('should add tags when provided', () => {
    const routes: RouteDefinition[] = [
      {
        method: 'get',
        path: '/api/users',
        summary: 'List users',
        tags: ['Users'],
        responses: {
          200: { description: 'Success' },
        },
      },
    ]

    const paths = buildPaths(routes)

    expect(paths['/api/users']?.get?.tags).toEqual(['Users'])
  })

  it('should not add tags when not provided', () => {
    const routes: RouteDefinition[] = [
      {
        method: 'get',
        path: '/api/healthcheck',
        summary: 'Health',
        responses: {
          200: { description: 'Success' },
        },
      },
    ]

    const paths = buildPaths(routes)

    expect(paths['/api/healthcheck']?.get?.tags).toBeUndefined()
  })

  it('should handle parameters with explicit required true', () => {
    const routes: RouteDefinition[] = [
      {
        method: 'get',
        path: '/api/users/{id}',
        summary: 'Get user',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: { description: 'Success' },
        },
      },
    ]

    const paths = buildPaths(routes)

    expect(paths['/api/users/{id}']?.get?.parameters).toEqual([
      {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string' },
        description: undefined,
      },
    ])
  })

  it('should default required to true for path parameters when not specified', () => {
    const routes: RouteDefinition[] = [
      {
        method: 'get',
        path: '/api/users/{id}',
        summary: 'Get user',
        parameters: [
          {
            name: 'id',
            in: 'path',
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: { description: 'Success' },
        },
      },
    ]

    const paths = buildPaths(routes)

    const param = paths['/api/users/{id}']?.get?.parameters?.[0] as any
    expect(param.required).toBe(true)
  })

  it('should default required to false for query parameters when not specified', () => {
    const routes: RouteDefinition[] = [
      {
        method: 'get',
        path: '/api/users',
        summary: 'List users',
        parameters: [
          {
            name: 'search',
            in: 'query',
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: { description: 'Success' },
        },
      },
    ]

    const paths = buildPaths(routes)

    const param = paths['/api/users']?.get?.parameters?.[0] as any
    expect(param.required).toBe(false)
  })

  it('should handle parameters with description', () => {
    const routes: RouteDefinition[] = [
      {
        method: 'get',
        path: '/api/users/{id}',
        summary: 'Get user',
        parameters: [
          {
            name: 'id',
            in: 'path',
            description: 'The user ID',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: { description: 'Success' },
        },
      },
    ]

    const paths = buildPaths(routes)

    const param = paths['/api/users/{id}']?.get?.parameters?.[0] as any
    expect(param.description).toBe('The user ID')
  })

  it('should handle request body with DTO reference', () => {
    class CreateUserDto {}

    const routes: RouteDefinition[] = [
      {
        method: 'post',
        path: '/api/users',
        summary: 'Create user',
        requestBody: { dto: CreateUserDto },
        responses: {
          201: { description: 'Created' },
        },
      },
    ]

    const paths = buildPaths(routes)

    expect(paths['/api/users']?.post?.requestBody).toEqual({
      required: true,
      description: undefined,
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/CreateUserDto',
          },
        },
      },
    })
  })

  it('should handle request body with description', () => {
    class CreateUserDto {}

    const routes: RouteDefinition[] = [
      {
        method: 'post',
        path: '/api/users',
        summary: 'Create user',
        requestBody: { dto: CreateUserDto, description: 'User data payload' },
        responses: {
          201: { description: 'Created' },
        },
      },
    ]

    const paths = buildPaths(routes)

    expect((paths['/api/users']?.post?.requestBody as any)?.description).toBe('User data payload')
  })

  it('should handle responses with schema', () => {
    const routes: RouteDefinition[] = [
      {
        method: 'get',
        path: '/api/users',
        summary: 'List users',
        responses: {
          200: {
            description: 'Success',
            schema: { type: 'array', items: { type: 'object' } },
          },
        },
      },
    ]

    const paths = buildPaths(routes)

    const response200 = paths['/api/users']?.get?.responses?.['200'] as any
    expect(response200.description).toBe('Success')
    expect(response200.content).toEqual({
      'application/json': {
        schema: { type: 'array', items: { type: 'object' } },
      },
    })
  })

  it('should handle responses without schema', () => {
    const routes: RouteDefinition[] = [
      {
        method: 'delete',
        path: '/api/users/{id}',
        summary: 'Delete user',
        responses: {
          204: { description: 'No Content' },
        },
      },
    ]

    const paths = buildPaths(routes)

    const response204 = paths['/api/users/{id}']?.delete?.responses?.['204'] as any
    expect(response204.description).toBe('No Content')
    expect(response204.content).toBeUndefined()
  })

  it('should handle multiple methods on same path', () => {
    const routes: RouteDefinition[] = [
      {
        method: 'get',
        path: '/api/users',
        summary: 'List users',
        responses: {
          200: { description: 'Success' },
        },
      },
      {
        method: 'post',
        path: '/api/users',
        summary: 'Create user',
        responses: {
          201: { description: 'Created' },
        },
      },
    ]

    const paths = buildPaths(routes)

    expect(paths['/api/users']?.get?.summary).toBe('List users')
    expect(paths['/api/users']?.post?.summary).toBe('Create user')
  })

  it('should handle empty parameters array', () => {
    const routes: RouteDefinition[] = [
      {
        method: 'get',
        path: '/api/healthcheck',
        summary: 'Health',
        parameters: [],
        responses: {
          200: { description: 'Success' },
        },
      },
    ]

    const paths = buildPaths(routes)
    expect(paths['/api/healthcheck']?.get?.parameters).toBeUndefined()
  })
})
