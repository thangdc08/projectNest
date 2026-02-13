import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { CreateUserDto } from './dto/create-user.dto'
import { UpdateUserDto } from './dto/update-user.dto'
import { UserRepository } from './user.repository'
import * as bcrypt from 'bcrypt'
import { User } from './entities/user.entity'
@Injectable()
export class UserService {
  constructor(private readonly userRepository: UserRepository) {}
  async create(createUserDto: CreateUserDto) {
    const { email, name, password } = createUserDto;
    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      throw new ConflictException('Email already in use');
    }
    const hashPassword = await bcrypt.hash(password, 10);
    const user = await this.userRepository.create({
      ...createUserDto,
      password: hashPassword,
    });
    return this.buildUserResponse(user);
  }

  //Học thêm builderUserResponse
  private buildUserResponse(user: User) {
    const { password, ...result } = user;
    return result;
  }

  async findAll() {
    const users = await this.userRepository.findAll();
    if (!users || users.length === 0) {
      return [];
    }
    return users.map((user) => this.buildUserResponse(user));
  }

  async findOne(id: number) {
    const user = await this.userRepository.findOneById(id);
    if (user) {
      return this.buildUserResponse(user);
    }
    return null;
  }

  async update(id: number, updateUserDto: UpdateUserDto) {
    const user = await this.userRepository.findOneById(id);

    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    // Nếu update email → check trùng
    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existingUser = await this.userRepository.findByEmail(updateUserDto.email);

      if (existingUser) {
        throw new ConflictException('Email already in use');
      }
    }

    // Nếu update password → hash lại
    if (updateUserDto.password) {
      updateUserDto.password = await bcrypt.hash(updateUserDto.password, 10);
    }

    // Merge dữ liệu mới vào user cũ
    Object.assign(user, updateUserDto);

    await this.userRepository.update(user);

    return this.buildUserResponse(user);
  }

  async remove(id: number) {
    const result = await this.userRepository.remove(id);
    if (result.affected === 0) {
      throw new NotFoundException(`User with id ${id} not found`);
    }
    return { message: 'User deleted successfully' };
  }
}
