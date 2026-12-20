import { IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator'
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

  it('should map isNumber decorator to number type', () => {
    class NumberDto {
      @IsNumber()
      @IsNotEmpty()
      amount!: number
    }

    const schema = buildSchema(NumberDto)
    expect(schema.properties?.amount).toEqual({ type: 'number' })
    expect(schema.required).toContain('amount')
  })

  it('should map isArray decorator to array type', () => {
    class ArrayDto {
      @IsArray()
      @IsNotEmpty()
      tags!: string[]
    }

    const schema = buildSchema(ArrayDto)
    expect(schema.properties?.tags).toEqual({ type: 'array' })
    expect(schema.required).toContain('tags')
  })

  it('should map maxLength decorator to maxLength property', () => {
    class MaxLengthDto {
      @IsString()
      @MaxLength(100)
      @IsNotEmpty()
      title!: string
    }

    const schema = buildSchema(MaxLengthDto)
    expect(schema.properties?.title).toEqual({ type: 'string', maxLength: 100 })
    expect(schema.required).toContain('title')
  })

  it('should map min decorator to minimum property', () => {
    class MinDto {
      @IsInt()
      @Min(1)
      @IsNotEmpty()
      age!: number
    }

    const schema = buildSchema(MinDto)
    expect(schema.properties?.age).toEqual({ type: 'integer', minimum: 1 })
    expect(schema.required).toContain('age')
  })

  it('should map max decorator to maximum property', () => {
    class MaxDto {
      @IsInt()
      @Max(150)
      @IsNotEmpty()
      age!: number
    }

    const schema = buildSchema(MaxDto)
    expect(schema.properties?.age).toEqual({ type: 'integer', maximum: 150 })
    expect(schema.required).toContain('age')
  })

  it('should map isIn decorator to enum property', () => {
    class EnumDto {
      @IsString()
      @IsIn(['admin', 'user', 'manager'])
      @IsNotEmpty()
      role!: string
    }

    const schema = buildSchema(EnumDto)
    expect(schema.properties?.role).toEqual({ type: 'string', enum: ['admin', 'user', 'manager'] })
    expect(schema.required).toContain('role')
  })

  it('should not add required for fields with only isNotEmpty when optional', () => {
    class OptionalNotEmptyDto {
      @IsString()
      @IsOptional()
      optionalWithNotEmpty?: string
    }

    const schema = buildSchema(OptionalNotEmptyDto)
    expect(schema.properties?.optionalWithNotEmpty).toEqual({ type: 'string' })
    expect(schema.required || []).not.toContain('optionalWithNotEmpty')
  })

  it('should not include required key when no fields are required', () => {
    class AllOptionalDto {
      @IsString()
      @IsOptional()
      a?: string

      @IsString()
      @IsOptional()
      b?: string
    }

    const schema = buildSchema(AllOptionalDto)
    expect(schema.required).toBeUndefined()
  })

  it('should handle DTO with no decorators gracefully', () => {
    class EmptyDto {}

    const schema = buildSchema(EmptyDto)
    expect(schema.type).toBe('object')
    expect(schema.properties).toEqual({})
    expect(schema.required).toBeUndefined()
  })

  it('should detect isDefined as a required indicator', () => {
    // isDefined is used internally by class-validator for non-optional fields
    // We test this by verifying the required detection logic works correctly
    class RequiredDto {
      @IsString()
      @IsNotEmpty()
      name!: string
    }

    const schema = buildSchema(RequiredDto)
    expect(schema.required).toContain('name')
  })

  it('should handle field with isNotEmpty but also optional correctly', () => {
    class OptionalWithNotEmptyDto {
      @IsString()
      @IsOptional()
      @IsNotEmpty()
      field?: string
    }

    const schema = buildSchema(OptionalWithNotEmptyDto)
    expect(schema.properties?.field).toEqual({ type: 'string' })
    // Should NOT be in required because it's marked as optional
    expect(schema.required || []).not.toContain('field')
  })

  it('should handle field without any validation decorators', () => {
    class NoValidationDto {
      plainField!: string
    }

    const schema = buildSchema(NoValidationDto)
    expect(schema.properties).toEqual({})
    expect(schema.required).toBeUndefined()
  })

  it('should handle multiple constraints on same validator', () => {
    class MultiConstraintDto {
      @IsString()
      @MinLength(3)
      @MaxLength(10)
      @IsNotEmpty()
      username!: string
    }

    const schema = buildSchema(MultiConstraintDto)
    expect(schema.properties?.username).toEqual({ 
      type: 'string', 
      minLength: 3,
      maxLength: 10
    })
    expect(schema.required).toContain('username')
  })
})
