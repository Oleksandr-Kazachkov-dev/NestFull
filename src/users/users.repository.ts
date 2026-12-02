import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateUserDto } from './dto/create-user.dto';
import { User, UserDocument } from './schemas/users.schema';

@Injectable()
export class UsersRepository {
  constructor(@InjectModel(User.name) private readonly users: Model<UserDocument>) {}

  async create(dto: CreateUserDto, passwordHash: string) {
    const user = await this.users.create({ name: dto.name, email: dto.email, password: passwordHash });
    return { _id: user._id, name: user.name, email: user.email };
  }

  findById(id: string) {
    return this.users.findById(id).select('name').lean().exec();
  }

  findAll() {
    return this.users.find().select('name').lean().exec();
  }

  findForSignIn(email: string, name: string) {
    return this.users.findOne({ email, name }).select('+password').exec();
  }

  upgradePassword(id: string, previousPassword: string, password: string) {
    return this.users.updateOne({ _id: id, password: previousPassword }, { password }).exec();
  }

  hasAccessSession(id: string, accessToken: string) {
    return this.users.exists({ _id: id, accessToken, isEnabled: true }).exec();
  }

  setSession(id: string, accessToken: string, refreshToken: string) {
    return this.users.updateOne({ _id: id }, { accessToken, refreshToken, isEnabled: true }).exec();
  }

  async rotateSession(id: string, previousRefreshToken: string, accessToken: string, refreshToken: string) {
    const result = await this.users.updateOne(
      { _id: id, refreshToken: previousRefreshToken, isEnabled: true },
      { accessToken, refreshToken },
    ).exec();
    return result.modifiedCount === 1;
  }

  clearSession(id: string, accessToken: string) {
    return this.users.updateOne(
      { _id: id, accessToken },
      { $set: { isEnabled: false }, $unset: { accessToken: 1, refreshToken: 1 } },
    ).exec();
  }
}
