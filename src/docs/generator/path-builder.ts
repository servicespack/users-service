import type { OpenAPIV3 } from 'openapi-types'
import type { RouteDefinition } from './types'

/**
 * Converte um array de RouteDefinition em um objeto OpenAPI Paths
 */
export function buildPaths(routes: RouteDefinition[]): OpenAPIV3.PathsObject {
  const paths: OpenAPIV3.PathsObject = {}

  for (const route of routes) {
    if (!paths[route.path]) {
      paths[route.path] = {}
    }

    const operation: OpenAPIV3.OperationObject = {
      summary: route.summary,
      description: route.description,
      responses: {},
    }

    if (route.tags) {
      operation.tags = route.tags
    }

    if (route.security) {
      operation.security = [{ bearerAuth: [] }]
    }

    if (route.parameters && route.parameters.length > 0) {
      operation.parameters = route.parameters.map(p => ({
        name: p.name,
        in: p.in,
        description: p.description,
        required: p.required ?? p.in === 'path',
        schema: p.schema,
      }))
    }

    if (route.requestBody) {
      operation.requestBody = {
        required: true,
        description: route.requestBody.description,
        content: {
          'application/json': {
            schema: {
              $ref: `#/components/schemas/${route.requestBody.dto.name}`,
            },
          },
        },
      }
    }

    for (const [statusCode, response] of Object.entries(route.responses)) {
      const responseObj: OpenAPIV3.ResponseObject = {
        description: response.description,
      }

      if (response.schema) {
        responseObj.content = {
          'application/json': {
            schema: response.schema,
          },
        }
      }

      operation.responses[statusCode] = responseObj
    }

    paths[route.path]![route.method] = operation
  }

  return paths
}
