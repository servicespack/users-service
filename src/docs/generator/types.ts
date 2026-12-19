import type { OpenAPIV3 } from 'openapi-types'

export interface RouteDefinition {
  method: 'get' | 'post' | 'put' | 'patch' | 'delete'
  path: string
  summary: string
  description?: string
  tags?: string[]
  security?: boolean
  parameters?: ParameterDefinition[]
  requestBody?: {
    dto: new (...args: any[]) => any
    description?: string
  }
  responses: Record<string | number, ResponseDefinition>
}

export interface ParameterDefinition {
  name: string
  in: 'query' | 'path' | 'header'
  description?: string
  required?: boolean
  schema: OpenAPIV3.SchemaObject
}

export interface ResponseDefinition {
  description: string
  schema?: OpenAPIV3.SchemaObject | OpenAPIV3.ReferenceObject
}
