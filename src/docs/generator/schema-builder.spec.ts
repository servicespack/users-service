import { IsBoolean, IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator'
import { describe, expect, it } from 'vitest'
import { CreateUserDto } from '../../adapters/dtos/create-user.dto'
import { UpdateUserDto } from '../../adapters/dtos/update-user.dto'
import { buildSchema } from './schema-builder'
import 'reflect-metadata'

describe(buildSchema.name, () => {
  it('should build schema for CreateUserDto', () => {
    const schema = buildSchema(CreateUserDto)

    expect(schema.type).toBe('object')
    expect(schema.properties).toBeDefined()
    expect(schema.properties?.name).toEqual({ type: 'string' })
    expect(schema.properties?.username).toEqual({ type: 'string' })
    expect(schema.properties?.email).toEqual({ type: 'string', format: 'email' })
    expect(schema.properties?.password).toEqual({ type: 'string', minLength: 8 })
    expect(schema.required).toContain('name')
    expect(schema.required).toContain('username')
    expect(schema.required).toContain('password')
  })

  it('should build schema for UpdateUserDto with optional fields', () => {
    const schema = buildSchema(UpdateUserDto)

    expect(schema.type).toBe('object')
    expect(schema.properties).toBeDefined()
    expect(schema.properties?.name).toEqual({ type: 'string' })
    expect(schema.properties?.username).toEqual({ type: 'string' })
    expect(schema.properties?.email).toEqual({ type: 'string', format: 'email' })
    // All fields are optional in UpdateUserDto
    expect(schema.required || []).toEqual([])
  })

  it('should handle various validators', () => {
    class TestDto {
      @IsString()
      @IsNotEmpty()
      stringField!: string

      @IsEmail()
      @IsNotEmpty()
      emailField!: string

      @IsInt()
      @IsNotEmpty()
      intField!: number

      @IsBoolean()
      @IsNotEmpty()
      boolField!: boolean

      @IsString()
      @MinLength(5)
      @IsNotEmpty()
      minLengthField!: string

      @IsString()
      @IsOptional()
      optionalField?: string
    }

    const schema = buildSchema(TestDto)

    expect(schema.properties?.stringField).toEqual({ type: 'string' })
    expect(schema.properties?.emailField).toEqual({ type: 'string', format: 'email' })
    expect(schema.properties?.intField).toEqual({ type: 'integer' })
    expect(schema.properties?.boolField).toEqual({ type: 'boolean' })
    expect(schema.properties?.minLengthField).toEqual({ type: 'string', minLength: 5 })
    expect(schema.properties?.optionalField).toEqual({ type: 'string' })

    expect(schema.required).toContain('stringField')
    expect(schema.required).toContain('emailField')
    expect(schema.required).toContain('intField')
    expect(schema.required).toContain('boolField')
    expect(schema.required).toContain('minLengthField')
    expect(schema.required).not.toContain('optionalField')
  })
})
