import type { OpenAPIV3 } from 'openapi-types'

/**
 * Schema do User (entidade de resposta)
 */
export const UserSchema: OpenAPIV3.SchemaObject = {
  type: 'object',
  properties: {
    id: {
      type: 'string',
      description: 'Unique identifier of the user (MongoDB ObjectId string)',
      example: '60d0fe4f5311236168a109ca',
    },
    name: {
      type: 'string',
      description: 'Full name of the user',
      example: 'John Doe',
    },
    email: {
      type: 'string',
      format: 'email',
      description: 'Unique email address',
      example: 'john@example.com',
    },
    username: {
      type: 'string',
      description: 'Unique username',
      example: 'johndoe',
    },
    isEmailVerified: {
      type: 'boolean',
      description: 'Indicates whether the email address has been verified',
      example: false,
    },
    roles: {
      type: 'array',
      items: {
        type: 'string',
      },
      description: 'Assigned roles for access control',
      example: ['user'],
    },
  },
  required: ['id', 'name', 'email', 'username', 'isEmailVerified', 'roles'],
}

/**
 * Schema de resposta de erro genérico
 */
export const ErrorResponseSchema: OpenAPIV3.SchemaObject = {
  type: 'object',
  properties: {
    error: {
      type: 'string',
      description: 'Error message description',
      example: 'Invalid credentials',
    },
  },
  required: ['error'],
}

/**
 * Schema de resposta de autenticação (tokens)
 */
export const AuthResponseSchema: OpenAPIV3.SchemaObject = {
  type: 'object',
  properties: {
    Authorization: {
      type: 'string',
      example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    },
    RefreshToken: {
      type: 'string',
      example: 'ad7e04392e999fe722eb486569ccd8a6d26a3a806842bda76589089f25bb2bab3855e6931017f134',
    },
  },
  required: ['Authorization', 'RefreshToken'],
}

/**
 * Schema de resposta de mensagem genérica
 */
export const MessageResponseSchema: OpenAPIV3.SchemaObject = {
  type: 'object',
  properties: {
    message: {
      type: 'string',
      example: 'Operation completed successfully',
    },
  },
  required: ['message'],
}

/**
 * Schema de resposta paginada de usuários
 */
export const PaginatedUsersSchema: OpenAPIV3.SchemaObject = {
  type: 'object',
  properties: {
    meta: {
      type: 'object',
      properties: {
        page: {
          type: 'integer',
          example: 1,
        },
        size: {
          type: 'integer',
          example: 10,
        },
        pages: {
          type: 'integer',
          example: 1,
        },
        total: {
          type: 'integer',
          example: 1,
        },
      },
      required: ['page', 'size', 'pages', 'total'],
    },
    data: {
      type: 'array',
      items: {
        $ref: '#/components/schemas/User',
      },
    },
  },
  required: ['meta', 'data'],
}

/**
 * Schema de healthcheck
 */
export const HealthcheckResponseSchema: OpenAPIV3.SchemaObject = {
  type: 'object',
  properties: {
    healthcheck: {
      type: 'string',
      example: 'live',
    },
  },
  required: ['healthcheck'],
}

/**
 * Schema de resposta de verificação de email
 */
export const VerificationResponseSchema: OpenAPIV3.SchemaObject = {
  type: 'object',
  properties: {
    success: {
      type: 'string',
      example: 'Email verified',
    },
  },
  required: ['success'],
}
