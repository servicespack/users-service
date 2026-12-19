import type { OpenAPIV3 } from 'openapi-types'
import { getMetadataStorage } from 'class-validator'

/**
 * Converte uma classe DTO com decorators class-validator em um schema OpenAPI
 */
export function buildSchema(dtoClass: new (...args: any[]) => any): OpenAPIV3.SchemaObject {
  const storage = getMetadataStorage()
  const validationMetadatas = storage.getTargetValidationMetadatas(dtoClass, '', false, false)

  const properties: Record<string, OpenAPIV3.SchemaObject> = {}
  const required: string[] = []
  const optionalProperties = new Set<string>()

  // Primeira passagem: identificar propriedades opcionais
  for (const meta of validationMetadatas) {
    if (meta.name === 'isOptional') {
      optionalProperties.add(meta.propertyName)
    }
  }

  // Segunda passagem: construir propriedades
  for (const meta of validationMetadatas) {
    const prop = meta.propertyName

    if (!properties[prop]) {
      properties[prop] = {}
    }

    // Mapear decorators para tipos OpenAPI
    switch (meta.name) {
      case 'isString':
        properties[prop].type = 'string'
        break
      case 'isEmail':
        properties[prop].type = 'string'
        properties[prop].format = 'email'
        break
      case 'isInt':
        properties[prop].type = 'integer'
        break
      case 'isNumber':
        properties[prop].type = 'number'
        break
      case 'isBoolean':
        properties[prop].type = 'boolean'
        break
      case 'isArray':
        properties[prop].type = 'array'
        break
      case 'minLength':
        properties[prop].minLength = meta.constraints?.[0]
        break
      case 'maxLength':
        properties[prop].maxLength = meta.constraints?.[0]
        break
      case 'min':
        properties[prop].minimum = meta.constraints?.[0]
        break
      case 'max':
        properties[prop].maximum = meta.constraints?.[0]
        break
      case 'isIn':
        properties[prop].enum = meta.constraints?.[0]
        break
      case 'isNotEmpty':
        // isNotEmpty não define tipo, apenas marca como required
        break
    }
  }

  // Adicionar required fields (todos que não são opcionais)
  for (const prop of Object.keys(properties)) {
    if (!optionalProperties.has(prop)) {
      // Verificar se tem isNotEmpty ou outros validators que indicam required
      const hasRequiredValidator = validationMetadatas.some(
        (m: any) => m.propertyName === prop && (m.name === 'isNotEmpty' || m.name === 'isDefined'),
      )
      if (hasRequiredValidator) {
        required.push(prop)
      }
    }
  }

  const schema: OpenAPIV3.SchemaObject = {
    type: 'object',
    properties,
  }

  if (required.length > 0) {
    schema.required = required
  }

  return schema
}
