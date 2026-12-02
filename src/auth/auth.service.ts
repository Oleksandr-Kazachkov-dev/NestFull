import { randomUUID } from 'node:crypto';
import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isMongoId } from 'class-validator';
import { JwtService } from '@nestjs/jwt';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { UsersRepository } from '../users/users.repository';
import { AuthDto } from './dto/auth.log.dto';
import { hashPassword, isPasswordHash, verifyPassword } from './password';
import { jwtSecret, tokenDigest } from './session-token';

@Injectable()
export default class AuthService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly users: UsersRepository,
  ) {}

  async create(dto: CreateUserDto) {
    try {
      return await this.users.create(dto, await hashPassword(dto.password));
    } catch (error) {
      if (error.code === 11000) throw new ConflictException('Email is already registered');
      throw error;
    }
  }

  async signIn(dto: AuthDto) {
    const user = await this.users.findForSignIn(dto.email, dto.name);
    if (!user || !(await verifyPassword(dto.password, user.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!isPasswordHash(user.password)) {
      await this.users.upgradePassword(user.id, user.password, await hashPassword(dto.password));
    }

    const tokens = this.issueTokens(user.id);
    await this.users.setSession(user.id, tokenDigest(tokens.accessToken), tokenDigest(tokens.refreshToken));
    return tokens;
  }

  async refresh(token: string) {
    const { sub, purpose } = await this.jwt
      .verifyAsync(token, { secret: jwtSecret(this.config), algorithms: ['HS256'] })
      .catch(() => { throw new UnauthorizedException('Invalid refresh token'); });
    if (purpose !== 'refresh' || typeof sub !== 'string' || !isMongoId(sub)) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokens = this.issueTokens(sub);
    const rotated = await this.users.rotateSession(
      sub,
      tokenDigest(token),
      tokenDigest(tokens.accessToken),
      tokenDigest(tokens.refreshToken),
    );
    if (!rotated) throw new UnauthorizedException('Invalid refresh token');
    return tokens;
  }

  async signOut(userId: string, accessToken: string) {
    await this.users.clearSession(userId, tokenDigest(accessToken));
  }

  private issueTokens(sub: string) {
    const secret = jwtSecret(this.config);
    return {
      accessToken: this.jwt.sign({ sub, purpose: 'access' }, { secret, expiresIn: '15m', jwtid: randomUUID() }),
      refreshToken: this.jwt.sign({ sub, purpose: 'refresh' }, { secret, expiresIn: '7d', jwtid: randomUUID() }),
    };
  }
}
