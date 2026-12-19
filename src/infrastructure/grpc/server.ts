import { Buffer } from 'node:buffer'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import * as grpc from '@grpc/grpc-js'
import * as protoLoader from '@grpc/proto-loader'

import { UsersGrpcController } from '../../adapters/controllers/grpc/users-grpc.controller'
import { GetUserByIdUseCase } from '../../application/use-cases/users/get-user-by-id.use-case'
import { ListUsersUseCase } from '../../application/use-cases/users/list-users.use-case'
import { logger } from '../../config/logger'
import { UserModel } from '../database/mongoose/models/user.model'
import { MongooseUserRepository } from '../database/mongoose/repositories/mongoose-user.repository'

type GrpcHandler = (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => Promise<void>

function isValidApiKey(apiKey: unknown, authSecret: string): boolean {
  if (typeof apiKey !== 'string' || apiKey.length === 0) {
    return false
  }
  const keyBuffer = Buffer.from(apiKey)
  const secretBuffer = Buffer.from(authSecret)
  if (keyBuffer.length !== secretBuffer.length) {
    return false
  }
  return crypto.timingSafeEqual(keyBuffer, secretBuffer)
}

function withAuth(handler: GrpcHandler, authSecret?: string): GrpcHandler {
  return async (call, callback) => {
    if (authSecret) {
      const apiKey = call.metadata.get('x-api-key')[0]
      if (!isValidApiKey(apiKey, authSecret)) {
        callback({
          code: grpc.status.UNAUTHENTICATED,
          message: 'Missing or invalid API key',
        })
        return
      }
    }
    return handler(call, callback)
  }
}

export interface CreateGrpcServerOptions {
  getUserByIdUseCase?: GetUserByIdUseCase
  listUsersUseCase?: ListUsersUseCase
  controller?: UsersGrpcController
  authSecret?: string
}

export function getProtoPath(): string {
  const candidatePaths = [
    path.resolve(process.cwd(), 'src/infrastructure/grpc/protos/users.proto'),
    path.resolve(process.cwd(), 'dist/protos/users.proto'),
    path.resolve(process.cwd(), 'dist/infrastructure/grpc/protos/users.proto'),
    path.resolve(process.cwd(), 'protos/users.proto'),
  ]

  for (const candidate of candidatePaths) {
    if (fs.existsSync(candidate)) {
      return candidate
    }
  }

  return path.resolve(process.cwd(), 'src/infrastructure/grpc/protos/users.proto')
}

export function createGrpcServer(options?: CreateGrpcServerOptions): grpc.Server {
  const protoPath = getProtoPath()

  const packageDefinition = protoLoader.loadSync(protoPath, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  })

  const protoDescriptor = grpc.loadPackageDefinition(packageDefinition) as any
  const usersProto = protoDescriptor.users.v1

  let controller = options?.controller

  if (!controller) {
    const userRepository = new MongooseUserRepository(UserModel)
    const getUserByIdUseCase = options?.getUserByIdUseCase ?? new GetUserByIdUseCase(userRepository)
    const listUsersUseCase = options?.listUsersUseCase ?? new ListUsersUseCase(userRepository)

    controller = new UsersGrpcController({
      getUserByIdUseCase,
      listUsersUseCase,
    })
  }

  const authSecret = options?.authSecret
  const server = new grpc.Server()

  server.addService(usersProto.UserService.service, {
    GetUserById: withAuth(controller.getUserById, authSecret),
    ListUsers: withAuth(controller.listUsers, authSecret),
  })

  return server
}

export function startGrpcServer(
  server: grpc.Server,
  port: string | number,
): Promise<number> {
  return new Promise((resolve, reject) => {
    server.bindAsync(
      `0.0.0.0:${port}`,
      grpc.ServerCredentials.createInsecure(),
      (error, boundPort) => {
        if (error) {
          return reject(error)
        }
        logger.info(`gRPC server listening on ${boundPort}`)
        resolve(boundPort)
      },
    )
  })
}

export function stopGrpcServer(server: grpc.Server): Promise<void> {
  return new Promise((resolve) => {
    server.tryShutdown((error) => {
      if (error) {
        logger.error({ error }, 'Error during graceful gRPC shutdown, forcing shutdown')
        server.forceShutdown()
      }
      resolve()
    })
  })
}
