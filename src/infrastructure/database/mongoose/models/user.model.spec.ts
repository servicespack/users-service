import mongoose from 'mongoose'
import { describe, expect, it } from 'vitest'
import { UserModel, userSchema, userValidationRules } from './user.model'

describe('userModel transformations', () => {
  it('should transform toJSON correctly', () => {
    const transform = (userSchema as any).options.toJSON.transform

    const mockId = new mongoose.Types.ObjectId()
    const doc = {}
    const ret = {
      _id: mockId,
      __v: 0,
      name: 'Test User',
      email: 'test@example.com',
      password: 'hashed-password',
      emailVerificationKey: 'key',
      passwordResetToken: 'reset',
      passwordResetExpiresAt: new Date(),
      magicLoginToken: 'magic',
      magicLoginExpiresAt: new Date(),
      roles: ['user'],
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    transform(doc, ret)

    expect(ret).toEqual({
      id: mockId.toHexString(),
      name: 'Test User',
      email: 'test@example.com',
      roles: ['user'],
    })
    expect((ret as any)._id).toBeUndefined()
    expect((ret as any).__v).toBeUndefined()
    expect((ret as any).password).toBeUndefined()
    expect((ret as any).emailVerificationKey).toBeUndefined()
    expect((ret as any).passwordResetToken).toBeUndefined()
    expect((ret as any).passwordResetExpiresAt).toBeUndefined()
    expect((ret as any).magicLoginToken).toBeUndefined()
    expect((ret as any).magicLoginExpiresAt).toBeUndefined()
    expect((ret as any).createdAt).toBeUndefined()
    expect((ret as any).updatedAt).toBeUndefined()
  })

  it('should transform toObject correctly', () => {
    const transform = (userSchema as any).options.toObject.transform

    const mockId = new mongoose.Types.ObjectId()
    const doc = {}
    const ret = {
      _id: mockId,
      __v: 0,
      name: 'Test User',
      email: 'test@example.com',
      password: 'hashed-password',
      emailVerificationKey: 'key',
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    transform(doc, ret)

    expect(ret).toEqual({
      id: mockId.toHexString(),
      name: 'Test User',
      email: 'test@example.com',
      password: 'hashed-password',
      emailVerificationKey: 'key',
      createdAt: expect.any(Date),
      updatedAt: expect.any(Date),
    })
    expect((ret as any)._id).toBeUndefined()
    expect((ret as any).__v).toBeUndefined()
  })

  it('should define email and username with lowercase and trim options', () => {
    const emailPath = userSchema.path('email') as any
    const usernamePath = userSchema.path('username') as any

    expect(emailPath.options.lowercase).toBe(true)
    expect(emailPath.options.trim).toBe(true)
    expect(usernamePath.options.lowercase).toBe(true)
    expect(usernamePath.options.trim).toBe(true)

    const rolesPath = userSchema.path('roles') as any
    const defaultVal = typeof rolesPath.defaultValue === 'function' ? rolesPath.defaultValue() : rolesPath.defaultValue
    expect(defaultVal).toEqual(['user'])
  })

  describe('schema field definitions', () => {
    it('should define name field as required String', () => {
      const namePath = userSchema.path('name') as any
      expect(namePath.instance).toBe('String')
      expect(namePath.options.required).toBe(true)
    })

    it('should define email field as required unique String', () => {
      const emailPath = userSchema.path('email') as any
      expect(emailPath.instance).toBe('String')
      expect(emailPath.options.required).toBe(true)
      expect(emailPath.options.unique).toBe(true)
    })

    it('should define username field as required unique String', () => {
      const usernamePath = userSchema.path('username') as any
      expect(usernamePath.instance).toBe('String')
      expect(usernamePath.options.required).toBe(true)
      expect(usernamePath.options.unique).toBe(true)
    })

    it('should define password field as required String', () => {
      const passwordPath = userSchema.path('password') as any
      expect(passwordPath.instance).toBe('String')
      expect(passwordPath.options.required).toBe(true)
    })

    it('should define emailVerificationKey field with default empty string', () => {
      const path = userSchema.path('emailVerificationKey') as any
      expect(path.instance).toBe('String')
      expect(path.defaultValue).toBe('')
    })

    it('should define isEmailVerified field with default false', () => {
      const path = userSchema.path('isEmailVerified') as any
      expect(path.instance).toBe('Boolean')
      expect(path.defaultValue).toBe(false)
    })

    it('should define roles field as array of strings with default ["user"]', () => {
      const rolesPath = userSchema.path('roles') as any
      expect(rolesPath.instance).toBe('Array')
      const defaultVal = typeof rolesPath.defaultValue === 'function' ? rolesPath.defaultValue() : rolesPath.defaultValue
      expect(defaultVal).toEqual(['user'])
    })

    it('should define passwordResetToken with default null', () => {
      const path = userSchema.path('passwordResetToken') as any
      expect(path.instance).toBe('String')
      expect(path.defaultValue).toBeNull()
    })

    it('should define passwordResetExpiresAt with default null', () => {
      const path = userSchema.path('passwordResetExpiresAt') as any
      expect(path.instance).toBe('Date')
      expect(path.defaultValue).toBeNull()
    })

    it('should define magicLoginToken with default null', () => {
      const path = userSchema.path('magicLoginToken') as any
      expect(path.instance).toBe('String')
      expect(path.defaultValue).toBeNull()
    })

    it('should define magicLoginExpiresAt with default null', () => {
      const path = userSchema.path('magicLoginExpiresAt') as any
      expect(path.instance).toBe('Date')
      expect(path.defaultValue).toBeNull()
    })

    it('should define timestamps option as true', () => {
      expect((userSchema as any).options.timestamps).toBe(true)
    })
  })

  describe('indexes', () => {
    it('should define a text index on name, email and username', () => {
      const indexes = userSchema.indexes()
      const textIndex = indexes.find((idx: any[]) => idx[1]?.name === 'text' || Object.values(idx[0]).includes('text'))
      expect(textIndex).toBeDefined()
      expect(textIndex![0]).toEqual({ name: 'text', email: 'text', username: 'text' })
    })

    it('should define a sparse index on passwordResetToken', () => {
      const indexes = userSchema.indexes()
      const tokenIndex = indexes.find((idx: any[]) => idx[0].passwordResetToken)
      expect(tokenIndex).toBeDefined()
      expect(tokenIndex![0]).toEqual({ passwordResetToken: 1 })
      expect(tokenIndex![1]).toEqual(expect.objectContaining({ sparse: true }))
    })

    it('should define a sparse index on magicLoginToken', () => {
      const indexes = userSchema.indexes()
      const tokenIndex = indexes.find((idx: any[]) => idx[0].magicLoginToken)
      expect(tokenIndex).toBeDefined()
      expect(tokenIndex![0]).toEqual({ magicLoginToken: 1 })
      expect(tokenIndex![1]).toEqual(expect.objectContaining({ sparse: true }))
    })
  })

  describe('userValidationRules', () => {
    it('should define bsonType as object', () => {
      expect(userValidationRules.$jsonSchema.bsonType).toBe('object')
    })

    it('should require name, email, username and password', () => {
      expect(userValidationRules.$jsonSchema.required).toEqual(['name', 'email', 'username', 'password'])
    })

    it('should define name property as string type', () => {
      expect(userValidationRules.$jsonSchema.properties.name).toEqual({
        bsonType: 'string',
        description: 'must be a string and is required',
      })
    })

    it('should define email property as string type', () => {
      expect(userValidationRules.$jsonSchema.properties.email).toEqual({
        bsonType: 'string',
        description: 'must be a string and is required',
      })
    })

    it('should define emailVerificationKey property as string type', () => {
      expect(userValidationRules.$jsonSchema.properties.emailVerificationKey).toEqual({
        bsonType: 'string',
      })
    })

    it('should define isEmailVerified property as bool type', () => {
      expect(userValidationRules.$jsonSchema.properties.isEmailVerified).toEqual({
        bsonType: 'bool',
      })
    })

    it('should define username property as string type', () => {
      expect(userValidationRules.$jsonSchema.properties.username).toEqual({
        bsonType: 'string',
        description: 'must be a string and is required',
      })
    })

    it('should define password property as string type', () => {
      expect(userValidationRules.$jsonSchema.properties.password).toEqual({
        bsonType: 'string',
        description: 'must be a string and is required',
      })
    })

    it('should define roles property as array of strings', () => {
      expect(userValidationRules.$jsonSchema.properties.roles).toEqual({
        bsonType: 'array',
        items: { bsonType: 'string' },
      })
    })

    it('should define passwordResetToken as string or null', () => {
      expect(userValidationRules.$jsonSchema.properties.passwordResetToken).toEqual({
        bsonType: ['string', 'null'],
      })
    })

    it('should define passwordResetExpiresAt as date or null', () => {
      expect(userValidationRules.$jsonSchema.properties.passwordResetExpiresAt).toEqual({
        bsonType: ['date', 'null'],
      })
    })

    it('should define magicLoginToken as string or null', () => {
      expect(userValidationRules.$jsonSchema.properties.magicLoginToken).toEqual({
        bsonType: ['string', 'null'],
      })
    })

    it('should define magicLoginExpiresAt as date or null', () => {
      expect(userValidationRules.$jsonSchema.properties.magicLoginExpiresAt).toEqual({
        bsonType: ['date', 'null'],
      })
    })
  })

  describe('userModel', () => {
    it('should be defined', () => {
      expect(UserModel).toBeDefined()
      expect(UserModel.modelName).toBe('User')
    })
  })
})
