import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { isMongoId } from 'class-validator';
import { jwtSecret, tokenDigest } from '../auth/session-token';
import { UsersRepository } from '../users/users.repository';

@Injectable()
export default class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly users: UsersRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const [scheme, token, extra] = (request.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token || extra) throw new UnauthorizedException();

    const { sub, purpose } = await this.jwt
      .verifyAsync(token, { secret: jwtSecret(this.config), algorithms: ['HS256'] })
      .catch(() => { throw new UnauthorizedException(); });

    if (purpose !== 'access' || typeof sub !== 'string' || !isMongoId(sub) ||
        !(await this.users.hasAccessSession(sub, tokenDigest(token)))) {
      throw new UnauthorizedException();
    }

    request.user = { id: sub, accessToken: token };
    return true;
  }
}
