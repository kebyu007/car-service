import {
  CanActivate,
  ExecutionContext,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JsonWebTokenError, JwtService, TokenExpiredError } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { protectedKey } from '../decorators/protected.decorator';
import { UserRoles } from '@/core/constants/constants';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isProtected = this.reflector.get<boolean>(
      protectedKey,
      context.getHandler(),
    );

    const http = context.switchToHttp();
    const req = http.getRequest<Request & { user: any }>();
    const res = http.getResponse<Response>();

    const accessToken = req.signedCookies?.['accessToken'];
    const refreshToken = req.signedCookies?.['refreshToken'];

    // Non-protected routes: try to set user silently (for header/nav)
    if (!isProtected) {
      if (accessToken) {
        try {
          req.user = await this.verifyAccessToken(accessToken);
        } catch {
          if (refreshToken) {
            try {
              req.user = await this.handleRefresh(refreshToken, res);
            } catch {
              // ignore
            }
          }
        }
      } else if (refreshToken) {
        try {
          req.user = await this.handleRefresh(refreshToken, res);
        } catch {
          // ignore
        }
      }
      return true;
    }

    const isApiRequest =
      req.path.startsWith('/api/') ||
      req.headers['accept']?.includes('application/json');

    const redirectToLogin = () => {
      if (isApiRequest) {
        throw new UnauthorizedException('No tokens provided. Please log in.');
      }
      res.redirect('/login');
      return false;
    };

    if (!accessToken && !refreshToken) {
      return redirectToLogin() as boolean;
    }

    if (!accessToken && refreshToken) {
      try {
        req.user = await this.handleRefresh(refreshToken, res);
        return true;
      } catch {
        return redirectToLogin() as boolean;
      }
    }

    try {
      req.user = await this.verifyAccessToken(accessToken);
    } catch (error) {
      if (error instanceof TokenExpiredError) {
        if (!refreshToken) {
          return redirectToLogin() as boolean;
        }
        try {
          req.user = await this.handleRefresh(refreshToken, res);
        } catch {
          return redirectToLogin() as boolean;
        }
      } else {
        throw error;
      }
    }

    return true;
  }

  private async verifyAccessToken(token: string): Promise<any> {
    try {
      return await this.jwtService.verifyAsync(token, {
        secret: this.configService.getOrThrow<string>('jwt.access_key'),
      });
    } catch (error) {
      if (error instanceof TokenExpiredError) throw error;
      if (error instanceof JsonWebTokenError)
        throw new UnauthorizedException('Invalid access token.');
      throw new InternalServerErrorException('Token verification failed.');
    }
  }

  private async handleRefresh(
    refreshToken: string,
    res: Response,
  ): Promise<any> {
    try {
      const payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.configService.getOrThrow<string>('jwt.refresh_key'),
      });

      const newAccessToken = await this.generateAccessToken({
        id: payload.id,
        role: payload.role,
      });

      res.cookie('accessToken', newAccessToken, {
        signed: true,
        httpOnly: true,
        secure: this.configService.get('NODE_ENV') === 'production',
        sameSite: 'lax',
      });

      return payload;
    } catch (error) {
      if (error instanceof TokenExpiredError) {
        throw new UnauthorizedException(
          'Session fully expired. Please log in again.',
        );
      }
      if (error instanceof JsonWebTokenError) {
        throw new UnauthorizedException('Invalid refresh token.');
      }
      throw new InternalServerErrorException('Failed to refresh session.');
    }
  }

  private async generateAccessToken(payload: {
    id: string;
    role: UserRoles;
  }): Promise<string> {
    return this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow('jwt.access_key'),
      expiresIn: this.configService.getOrThrow('jwt.access_ex'),
    });
  }
}
