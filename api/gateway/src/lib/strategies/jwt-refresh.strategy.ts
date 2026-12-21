import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { JwtRefreshPayload } from '@mikrochop/shared';
import { AppRequest } from '../types/fastify.types';

// Each client app uses its own cookie name to avoid cross-app token collisions
// when multiple apps run on the same localhost origin in development.
const REFRESH_COOKIE_NAMES = ['refresh_token', 'rt_business', 'rt_web', 'rt_studio'];

function extractRefreshToken(req: AppRequest): string | null {
  if (!req?.cookies) return null;
  for (const name of REFRESH_COOKIE_NAMES) {
    if (req.cookies[name]) return req.cookies[name];
  }
  return null;
}

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([extractRefreshToken]),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      passReqToCallback: true,
    });
  }

  async validate(req: AppRequest, payload: JwtRefreshPayload) {
    const refreshToken = extractRefreshToken(req);

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token missing');
    }

    return {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      adminRole: payload.adminRole ?? null,
      sessionId: payload.sid,
      refreshToken,
    };
  }
}