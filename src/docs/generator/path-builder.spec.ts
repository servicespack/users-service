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

  it('should handle parameters', () => {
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
})
