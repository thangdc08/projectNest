import { InjectRepository } from "@nestjs/typeorm";
import { User } from "./entities/user.entity";
import { Repository } from "typeorm";
import { Injectable } from "@nestjs/common";
import { CreateUserDto } from "./dto/create-user.dto";

@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
  ) {}

  findByEmail(email: string) {
    return this.repo.findOne({ where: { email } });
  }
  create(userData: CreateUserDto) {
    const user = this.repo.create(userData);
    return this.repo.save(user);
  }

  findAll() {
    return this.repo.find();
  }

  findOneById(id: number) {
    return this.repo.findOne({ where: { id } });
  }

  update(user: User) {
    return this.repo.save(user);
  }
  
  remove(id: number) {
    return this.repo.delete(id);
  }
}

