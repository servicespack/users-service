import { describe, expect, it, vi } from 'vitest'
import { User } from '../../../../domain/entities/user.entity'
import { UserNotFoundError } from '../../../../domain/errors'
import { MongooseUserRepository } from './mongoose-user.repository'

describe(MongooseUserRepository.name, () => {
  describe('create', () => {
    it('should create and return a domain user', async () => {
      const mockDoc = {
        id: 'new-id',
        _id: 'new-id',
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
        isEmailVerified: false,
        emailVerificationKey: 'key',
        roles: ['user'],
      }
      const mockModel = {
        create: vi.fn().mockResolvedValue(mockDoc),
      } as any
      const repository = new MongooseUserRepository(mockModel)
      const user = new User({
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
      })

      const result = await repository.create(user)

      expect(mockModel.create).toHaveBeenCalledWith(expect.objectContaining({
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
      }))
      expect(result).toBeInstanceOf(User)
      expect(result.name).toBe('John')
    })
  })

  describe('findById', () => {
    it('should return null when user is not found', async () => {
      const mockModel = {
        findById: vi.fn().mockResolvedValue(null),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      const result = await repository.findById('missing-id')

      expect(result).toBeNull()
      expect(mockModel.findById).toHaveBeenCalledWith('missing-id')
    })

    it('should return domain user when found', async () => {
      const mockDoc = {
        id: 'user-id',
        _id: 'user-id',
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
        isEmailVerified: false,
        emailVerificationKey: 'key',
        roles: ['user'],
      }
      const mockModel = {
        findById: vi.fn().mockResolvedValue(mockDoc),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      const result = await repository.findById('user-id')

      expect(result).toBeInstanceOf(User)
      expect(result?.id).toBe('user-id')
    })
  })

  describe('findByUsername', () => {
    it('should return null when username is not found', async () => {
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(null),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      const result = await repository.findByUsername('nonexistent')

      expect(result).toBeNull()
      expect(mockModel.findOne).toHaveBeenCalledWith({ username: 'nonexistent' })
    })

    it('should normalize username to lowercase and trimmed', async () => {
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(null),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      await repository.findByUsername('  JohnDoe  ')

      expect(mockModel.findOne).toHaveBeenCalledWith({ username: 'johndoe' })
    })

    it('should return domain user when found', async () => {
      const mockDoc = {
        id: 'user-id',
        _id: 'user-id',
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
        isEmailVerified: false,
        emailVerificationKey: '',
        roles: ['user'],
      }
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(mockDoc),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      const result = await repository.findByUsername('john')

      expect(result).toBeInstanceOf(User)
      expect(result?.username).toBe('john')
    })
  })

  describe('findByEmail', () => {
    it('should return null when finding by email and document is not found', async () => {
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(null),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      const result = await repository.findByEmail('notfound@example.com')
      expect(result).toBeNull()
    })

    it('should normalize email to lowercase and trimmed', async () => {
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(null),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      await repository.findByEmail('  John@Example.COM  ')

      expect(mockModel.findOne).toHaveBeenCalledWith({ email: 'john@example.com' })
    })
  })

  describe('findByResetToken', () => {
    it('should return null when finding by reset token and document is not found', async () => {
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(null),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      const result = await repository.findByResetToken('nonexistent-token')
      expect(result).toBeNull()
      expect(mockModel.findOne).toHaveBeenCalledWith({ passwordResetToken: User.hashToken('nonexistent-token') })
    })

    it('should return domain user when found by reset token', async () => {
      const hashedToken = User.hashToken('reset-token')
      const mockDoc = {
        id: 'user-id',
        _id: 'user-id',
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
        isEmailVerified: false,
        emailVerificationKey: '',
        roles: ['user'],
        passwordResetToken: hashedToken,
      }
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(mockDoc),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      const result = await repository.findByResetToken('reset-token')

      expect(result).toBeInstanceOf(User)
      expect(mockModel.findOne).toHaveBeenCalledWith({ passwordResetToken: hashedToken })
    })
  })

  describe('findByUsernameOrEmail', () => {
    it('should query with normalized identifier in both username and email fields', async () => {
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(null),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      await repository.findByUsernameOrEmail('  JohnDoe  ')

      expect(mockModel.findOne).toHaveBeenCalledWith({
        $or: [
          { username: 'johndoe' },
          { email: 'johndoe' },
        ],
      })
    })

    it('should return domain user when found', async () => {
      const mockDoc = {
        id: 'user-id',
        _id: 'user-id',
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
        isEmailVerified: false,
        emailVerificationKey: '',
        roles: ['user'],
      }
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(mockDoc),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      const result = await repository.findByUsernameOrEmail('john')

      expect(result).toBeInstanceOf(User)
    })

    it('should return null when not found', async () => {
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(null),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      const result = await repository.findByUsernameOrEmail('nonexistent')

      expect(result).toBeNull()
    })
  })

  describe('findByMagicLoginToken', () => {
    it('should query by hashed token', async () => {
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(null),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      await repository.findByMagicLoginToken('magic-token')

      expect(mockModel.findOne).toHaveBeenCalledWith({ magicLoginToken: User.hashToken('magic-token') })
    })

    it('should return domain user when found', async () => {
      const mockDoc = {
        id: 'user-id',
        _id: 'user-id',
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
        isEmailVerified: false,
        emailVerificationKey: '',
        roles: ['user'],
        magicLoginToken: User.hashToken('magic-token'),
      }
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(mockDoc),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      const result = await repository.findByMagicLoginToken('magic-token')

      expect(result).toBeInstanceOf(User)
    })

    it('should return null when not found', async () => {
      const mockModel = {
        findOne: vi.fn().mockResolvedValue(null),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      const result = await repository.findByMagicLoginToken('nonexistent')

      expect(result).toBeNull()
    })
  })

  describe('consumeMagicLoginToken', () => {
    it('should find, unset magic login fields and return domain user', async () => {
      const hashedToken = User.hashToken('magic-token')
      const mockDoc = {
        id: 'user-id',
        _id: 'user-id',
        name: 'John',
        email: 'john@example.com',
        username: 'john',
        password: 'hashed',
        isEmailVerified: false,
        emailVerificationKey: '',
        roles: ['user'],
      }
      const mockModel = {
        findOneAndUpdate: vi.fn().mockResolvedValue(mockDoc),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      const result = await repository.consumeMagicLoginToken('magic-token')

      expect(result).toBeInstanceOf(User)
      expect(mockModel.findOneAndUpdate).toHaveBeenCalledWith(
        {
          magicLoginToken: hashedToken,
          magicLoginExpiresAt: { $gt: expect.any(Date) },
        },
        { $unset: { magicLoginToken: '', magicLoginExpiresAt: '' } },
        { new: true },
      )
    })

    it('should return null when token is not found or expired', async () => {
      const mockModel = {
        findOneAndUpdate: vi.fn().mockResolvedValue(null),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      const result = await repository.consumeMagicLoginToken('invalid')

      expect(result).toBeNull()
    })
  })

  describe('list', () => {
    it('should return paginated users with total', async () => {
      const mockDocs = [
        {
          id: 'u1',
          _id: 'u1',
          name: 'A',
          email: 'a@a.com',
          username: 'a',
          password: 'p',
          isEmailVerified: false,
          emailVerificationKey: '',
          roles: ['user'],
        },
      ]
      const mockModel = {
        find: vi.fn().mockReturnValue({
          skip: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue(mockDocs),
          }),
        }),
        countDocuments: vi.fn().mockResolvedValue(1),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      const result = await repository.list({ page: 1, size: 10, search: 'test' })

      expect(result.total).toBe(1)
      expect(result.users).toHaveLength(1)
      expect(result.users[0]).toBeInstanceOf(User)
    })

    it('should not add text search filter when search is empty', async () => {
      const chain = { skip: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }) }
      const mockModel = {
        find: vi.fn().mockReturnValue(chain),
        countDocuments: vi.fn().mockResolvedValue(0),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      await repository.list({ page: 1, size: 10 })

      expect(mockModel.find).toHaveBeenCalledWith({})
    })

    it('should not add text search filter when search is empty string', async () => {
      const chain = { skip: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }) }
      const mockModel = {
        find: vi.fn().mockReturnValue(chain),
        countDocuments: vi.fn().mockResolvedValue(0),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      await repository.list({ page: 1, size: 10, search: '' })

      expect(mockModel.find).toHaveBeenCalledWith({})
    })

    it('should add text search when search is non-empty', async () => {
      const chain = { skip: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }) }
      const mockModel = {
        find: vi.fn().mockReturnValue(chain),
        countDocuments: vi.fn().mockResolvedValue(0),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      await repository.list({ page: 1, size: 10, search: 'john' })

      expect(mockModel.find).toHaveBeenCalledWith({ $text: { $search: 'john' } })
    })
  })

  describe('update', () => {
    it('should throw UserNotFoundError when updating non-existent user', async () => {
      const mockModel = {
        findById: vi.fn().mockResolvedValue(null),
      } as any
      const repository = new MongooseUserRepository(mockModel)
      const user = new User({
        id: 'invalid-id',
        name: 'name',
        username: 'username',
        email: 'email',
        password: 'password',
      })

      await expect(repository.update(user)).rejects.toThrow(UserNotFoundError)
    })

    it('should update user roles and save', async () => {
      const mockDoc = {
        id: 'user-id-1',
        name: 'name',
        username: 'username',
        email: 'email@example.com',
        password: 'password',
        isEmailVerified: true,
        emailVerificationKey: '',
        roles: ['user'],
        passwordResetToken: undefined,
        passwordResetExpiresAt: undefined,
        save: vi.fn().mockResolvedValue(undefined),
      }
      const mockModel = {
        findById: vi.fn().mockResolvedValue(mockDoc),
      } as any
      const repository = new MongooseUserRepository(mockModel)
      const user = new User({
        id: 'user-id-1',
        name: 'name',
        username: 'username',
        email: 'email@example.com',
        password: 'password',
        roles: ['admin', 'user'],
      })

      const updated = await repository.update(user)
      expect(mockDoc.roles).toEqual(['admin', 'user'])
      expect(mockDoc.save).toHaveBeenCalled()
      expect(updated.roles).toEqual(['admin', 'user'])
    })
  })

  describe('delete', () => {
    it('should call findByIdAndDelete with the given id', async () => {
      const mockModel = {
        findByIdAndDelete: vi.fn().mockResolvedValue({}),
      } as any
      const repository = new MongooseUserRepository(mockModel)

      await repository.delete('user-id')

      expect(mockModel.findByIdAndDelete).toHaveBeenCalledWith('user-id')
    })
  })
})
