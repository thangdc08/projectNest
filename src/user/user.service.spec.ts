import { Test, TestingModule } from '@nestjs/testing'
import { UserService } from './user.service'
import { UserRepository } from './user.repository'
import * as bcrypt from 'bcrypt'
import { create } from 'domain'

jest.mock('bcrypt')
const mockUserRepository = () => ({
  findByEmail: jest.fn(),
  create: jest.fn(),
  findAll: jest.fn(),
  findOneById: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
})

describe('UserService', () => {
  let service: UserService
  let repository: jest.Mocked<UserRepository>
  const mockRepository = mockUserRepository()

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: UserRepository,
          useValue: mockRepository,
        },
      ],
    }).compile()

    service = module.get<UserService>(UserService)
    repository = module.get<jest.Mocked<UserRepository>>(UserRepository)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  // Test create method
  //Trường hợp thành công
  it('should create a new user', async () => {
    const createUserDto = {
      email: 'dinhcaothang@gmail.com',
      name: 'Thang Dinh',
      password: 'password123',
    }
    const hashedPassword = 'hashedPassword123'
    repository.findByEmail.mockResolvedValue(null)
    ;(bcrypt.hash as jest.Mock).mockResolvedValue(hashedPassword)

    repository.create.mockResolvedValue({
      id: 1,
      email: createUserDto.email,
      name: createUserDto.name,
      password: hashedPassword,
      createdAt: new Date(),
    })

    const result = await service.create(createUserDto)

    expect(repository.findByEmail).toHaveBeenCalledWith(createUserDto.email)
    expect(bcrypt.hash).toHaveBeenCalledWith(createUserDto.password, 10)
    expect(repository.create).toHaveBeenCalledWith({
      ...createUserDto,
      password: hashedPassword,
    })

    expect(result).toEqual({
      id: 1,
      email: createUserDto.email,
      name: createUserDto.name,
      createdAt: expect.any(Date),
    })
  })

  //Trường hợp email đã tồn tại
  it('should throw ConflictException if email already exists', async () => {
    const createUserDto = {
      email: 'dinhcaothang@gmail.com',
      name: 'Thang Dinh',
      password: 'password123',
    }
    repository.findByEmail.mockResolvedValue({
      id: 1,
      email: createUserDto.email,
      name: createUserDto.name,
      password: 'somehashedpassword',
      createdAt: new Date(),
    })
    await expect(service.create(createUserDto)).rejects.toThrow('Email already in use')
    expect(repository.findByEmail).toHaveBeenCalledWith(createUserDto.email)
  })

  //Trường hợp findAll trả về đúng dữ liệu
  it('should return an array of users', async () => {
    const users = [
      {
        id: 1,
        email: 'user1@example.com',
        name: 'User One',
        password: 'hashedpassword1',
        createdAt: new Date(),
      },
      {
        id: 2,
        email: 'user2@example.com',
        name: 'User Two',
        password: 'hashedpassword2',
        createdAt: new Date(),
      },
    ]
    repository.findAll.mockResolvedValue(users) // Mock dữ liệu trả về

    const result = await service.findAll()

    expect(repository.findAll).toHaveBeenCalled()
    expect(result).toEqual([
      {
        id: 1,
        email: 'user1@example.com',
        name: 'User One',
        createdAt: expect.any(Date),
      },
      {
        id: 2,
        email: 'user2@example.com',
        name: 'User Two',
        createdAt: expect.any(Date),
      },
    ])
  })

  // Trường hợp findAll trả về mảng rỗng
  it('should return an empty array if no users found', async () => {
    repository.findAll.mockResolvedValue([]) // Mock trả về mảng rỗng
    const result = await service.findAll()
    expect(repository.findAll).toHaveBeenCalled()
    expect(result).toEqual([])
  })

  // Trường hợp findOne trả về đúng dữ liệu
  it('should return a user by id', async () => {
    const user = {
      id: 1,
      email: 'user1@example.com',
      name: 'User One',
      password: 'hashedpassword1',
      createdAt: new Date(),
    }
    repository.findOneById.mockResolvedValue(user) // Mock dữ liệu trả về

    const result = await service.findOne(1)
    expect(repository.findOneById).toHaveBeenCalledWith(1)
    expect(result).toEqual({
      id: 1,
      email: 'user1@example.com',
      name: 'User One',
      createdAt: expect.any(Date),
    })
  })

  // Trường hợp findOne không tìm thấy user
  it('should return null if user not found', async () => {
    repository.findOneById.mockResolvedValue(null) // Mock trả về null
    const result = await service.findOne(1)
    expect(repository.findOneById).toHaveBeenCalledWith(1)
    expect(result).toBeNull()
  })

  //Trường hợp update thành công không đổi password
  it('should update a user by id no change password', async () => {
    const existingUser = {
      id: 1,
      email: 'user1@example.com',
      name: 'User One',
      password: 'hashedpassword1',
      createdAt: new Date(),
    }

    repository.findOneById.mockResolvedValue(existingUser)
    repository.update.mockResolvedValue(existingUser)

    const result = await service.update(1, {
      name: 'New Name',
    })

    expect(repository.findOneById).toHaveBeenCalledWith(1)

    // Không đổi email → không check trùng
    expect(repository.findByEmail).not.toHaveBeenCalled()

    // Kiểm tra update được gọi với object đã merge
    expect(repository.update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        email: 'user1@example.com',
        name: 'New Name',
      }),
    )
    // Kiểm tra result trả về (đã remove password)
    expect(result).toEqual({
      id: 1,
      email: 'user1@example.com',
      name: 'New Name',
      createdAt: expect.any(Date),
    })
  })

  //Trường hợp update thành công có đổi password
  it('should update a user by id with change password', async () => {
    const existingUser = {
      id: 1,
      email: 'user1@example.com',
      name: 'User One',
      password: 'hashedpassword1',
      createdAt: new Date(),
    }

    const newPassword = 'newpassword123'
    const hashedNewPassword = 'hashedNewPassword123'

    repository.findOneById.mockResolvedValue(existingUser) // Mock user tồn tại
    ;(bcrypt.hash as jest.Mock).mockResolvedValue(hashedNewPassword) // Mock hàm hash trả về mật khẩu đã hash
    repository.update.mockResolvedValue({
      ...existingUser,
      password: hashedNewPassword,
    }) // Mock hàm update trả về user đã được cập nhật

    const result = await service.update(1, {
      password: newPassword,
    })
    expect(repository.findOneById).toHaveBeenCalledWith(1)
    expect(bcrypt.hash).toHaveBeenCalledWith(newPassword, 10)
    expect(repository.update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        email: 'user1@example.com',
        name: 'User One',
        password: hashedNewPassword,
        createdAt: new Date(),
      }),
    )
    expect(result).toEqual({
      id: 1,
      email: 'user1@example.com',
      name: 'User One',
      createdAt: expect.any(Date),
    })
  })

  //Trường hợp update không tìm thấy user
  it('should throw NotFoundException if user to update not found', async () => {
    repository.findOneById.mockResolvedValue(null)
    await expect(service.update(1, { name: 'New Name' })).rejects.toThrow(
      'User with id 1 not found',
    )
    expect(repository.findOneById).toHaveBeenCalledWith(1)
  })

  //Trường hợp update đổi email trùng
  it('should throw ConflictException if updating email to an existing one', async () => {
    const existingUser = {
      id: 1,
      email: 'user1@example.com',
      name: 'User One',
      password: 'hashedpassword1',
      createdAt: new Date(),
    }
    const anotherUser = {
      id: 2,
      email: 'user2@example.com',
      name: 'User One',
      password: 'hashedpassword1',
      createdAt: new Date(),
    };

    repository.findOneById.mockResolvedValue(existingUser)
    repository.findByEmail.mockResolvedValue(anotherUser)
    await expect(
      service.update(1, { email: 'user2@example.com' }),
    ).rejects.toThrow('Email already in use')

    expect(repository.findOneById).toHaveBeenCalledWith(1)
    expect(repository.findByEmail).toHaveBeenCalledWith('user2@example.com')
  })

  //Trường hợp xóa thành công
  it('should delete a user by id', async () => {
    repository.remove.mockResolvedValue({
      raw: [],
      affected: 1,
    })
    const result = await service.remove(1)
    expect(repository.remove).toHaveBeenCalledWith(1)
    expect(result).toEqual({ message: 'User deleted successfully' })
  })

  //Trường hợp xóa không thành công
  it('should throw NotFoundException if user to delete not found', async () => {
    repository.remove.mockResolvedValue({
      raw: [],
      affected: 0,
    })
    await expect(service.remove(1)).rejects.toThrow('User with id 1 not found')
    expect(repository.remove).toHaveBeenCalledWith(1)
  })
})
