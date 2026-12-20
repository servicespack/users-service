import { plainToInstance } from 'class-transformer'
import { ConfigurationDto } from './configuration.dto'

const {
  DATABASE_URI,
  HTTP_SERVER_PORT,
  GRPC_SERVER_PORT,
  GRPC_AUTH_SECRET,
  NODE_ENV,
  NOTIFICATIONS_API_URL,
  TOKEN_SECRET,
  TOKEN_EXPIRATION,
  MAGIC_LINK_EXPIRATION,
  MAGIC_LINK_LOGIN_URL,
  RESET_PASSWORD_URL,
  RATE_LIMIT_LOGIN_MAX,
  RATE_LIMIT_LOGIN_WINDOW_MS,
  RATE_LIMIT_CREATE_USER_MAX,
  RATE_LIMIT_CREATE_USER_WINDOW_MS,
  RATE_LIMIT_UPDATE_PASSWORD_MAX,
  RATE_LIMIT_UPDATE_PASSWORD_WINDOW_MS,
  RATE_LIMIT_VERIFICATION_MAX,
  RATE_LIMIT_VERIFICATION_WINDOW_MS,
} = process.env

const environment = (NODE_ENV || 'development') as 'development' | 'production'

const configuration = plainToInstance(ConfigurationDto, {
  environment,
  database: {
    uri: DATABASE_URI || 'mongodb://localhost:27017/users-service',
  },
  servers: {
    http: {
      port: HTTP_SERVER_PORT || '3000',
    },
    grpc: {
      port: GRPC_SERVER_PORT || '50051',
      authSecret: GRPC_AUTH_SECRET || (environment !== 'production' ? 'dev-grpc-secret' : ''),
    },
  },
  auth: {
    jwtSecret: TOKEN_SECRET || 'abcdef',
    jwtExpiration: TOKEN_EXPIRATION || '60',
    magicLinkExpiration: MAGIC_LINK_EXPIRATION || '15',
    magicLinkLoginUrl: MAGIC_LINK_LOGIN_URL || 'https://servicespack.com/login',
    resetPasswordUrl: RESET_PASSWORD_URL || 'https://servicespack.com/reset-password',
  },
  notifications: {
    url: NOTIFICATIONS_API_URL || 'http://localhost:3001',
  },
  rateLimit: {
    login: {
      max: Number(RATE_LIMIT_LOGIN_MAX) || 5,
      windowMs: Number(RATE_LIMIT_LOGIN_WINDOW_MS) || 900000,
    },
    createUser: {
      max: Number(RATE_LIMIT_CREATE_USER_MAX) || 3,
      windowMs: Number(RATE_LIMIT_CREATE_USER_WINDOW_MS) || 3600000,
    },
    updatePassword: {
      max: Number(RATE_LIMIT_UPDATE_PASSWORD_MAX) || 5,
      windowMs: Number(RATE_LIMIT_UPDATE_PASSWORD_WINDOW_MS) || 900000,
    },
    verification: {
      max: Number(RATE_LIMIT_VERIFICATION_MAX) || 5,
      windowMs: Number(RATE_LIMIT_VERIFICATION_WINDOW_MS) || 900000,
    },
  },
} as ConfigurationDto)

export { configuration }
