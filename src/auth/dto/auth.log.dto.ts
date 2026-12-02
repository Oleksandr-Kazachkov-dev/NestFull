import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsJWT, IsString, Length } from 'class-validator';

export class AuthDto {
  @ApiProperty()
  @IsString()
  @Length(3, 128)
  name: string;

  @ApiProperty()
  @IsEmail()
  @Length(3, 128)
  email: string;

  @ApiProperty()
  @IsString()
  @Length(8, 128)
  password: string;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsJWT()
  refreshToken: string;
}
