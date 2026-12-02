import { createHash } from 'node:crypto';
import { ConfigService } from '@nestjs/config';

export function tokenDigest(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function jwtSecret(config: ConfigService): string {
  const secret = config.getOrThrow<string>('JWT_SECRET');
  if (Buffer.byteLength(secret) < 32) {
    throw new Error('JWT_SECRET must be at least 32 bytes');
  }
  return secret;
}
