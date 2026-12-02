import { Body, Controller, Get, HttpCode, NotFoundException, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsMongoId } from 'class-validator';
import JwtAuthGuard from '../guards/local.auth.guards';
import { UsersService } from './users.service';

class FindUserDto {
  @ApiProperty()
  @IsMongoId()
  _id: string;
}

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('findAll')
  findAll() {
    return this.users.findAll();
  }

  @Post('findById')
  @HttpCode(200)
  async findById(@Body() dto: FindUserDto) {
    const user = await this.users.findById(dto._id);
    if (!user) throw new NotFoundException('User was not found');
    return user;
  }
}
