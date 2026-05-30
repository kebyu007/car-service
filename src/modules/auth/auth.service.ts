import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User } from '../users/models/user.model';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { SignUpDto } from './dtos/sign-up.dto';
import { SignInDto } from './dtos/sign-in.dto';
import { JwtService } from '@nestjs/jwt';
import { UserRoles } from '@/core/constants/constants';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(payload: SignInDto, res: Response) {
    const existing = await this.userModel.findOne({ email: payload.email });

    if (!existing) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    const isSame = await this.comparePass(payload.password, existing.password);

    if (!isSame) {
      throw new ConflictException('Parol noto\'g\'ri');
    }

    const tokenPayload = {
      id: existing.id,
      role: existing.role,
      name: existing.name,
      email: existing.email,
    };

    const accessToken = await this.generateAccessToken(tokenPayload);
    const refreshToken = await this.generateRefreshToken(tokenPayload);

    const isProduction = this.configService.get('NODE_ENV') === 'production';
    res.cookie('accessToken', accessToken, {
      signed: true,
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      expires: new Date(
        Date.now() + (this.configService.get<number>('ACC_T_EX') || 600) * 1000,
      ),
    });
    res.cookie('refreshToken', refreshToken, {
      signed: true,
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
    });

    return res.json({ success: true, redirect: '/' });
  }

  async register(payload: SignUpDto, res: Response) {
    const existing = await this.userModel.findOne({ email: payload.email });

    if (existing) {
      throw new ConflictException('Bu email allaqachon ro\'yxatdan o\'tgan');
    }

    const user = await this.userModel.create({
      name: payload.name,
      age: payload?.age,
      email: payload.email,
      password: await this.hashPass(payload.password),
    });

    const tokenPayload = {
      id: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
    };

    const accessToken = await this.generateAccessToken(tokenPayload);
    const refreshToken = await this.generateRefreshToken(tokenPayload);

    const isProduction = this.configService.get('NODE_ENV') === 'production';
    res.cookie('accessToken', accessToken, {
      signed: true,
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      expires: new Date(
        Date.now() + (this.configService.get<number>('ACC_T_EX') || 600) * 1000,
      ),
    });
    res.cookie('refreshToken', refreshToken, {
      signed: true,
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
    });

    return res.json({ success: true, redirect: '/' });
  }

  async forgotPass() {}

  async resetPass() {}

  private async hashPass(pass: string): Promise<string> {
    return bcrypt.hash(pass, 10);
  }

  private async comparePass(orPass: string, hPass: string): Promise<boolean> {
    return bcrypt.compare(orPass, hPass);
  }

  private async generateAccessToken(payload: {
    id: string;
    role: UserRoles;
    name: string;
    email: string;
  }) {
    return this.jwtService.signAsync(payload, {
      secret: this.configService.get('jwt.access_key'),
      expiresIn: this.configService.get('jwt.access_ex'),
    });
  }

  private async generateRefreshToken(payload: {
    id: string;
    role: UserRoles;
    name: string;
    email: string;
  }) {
    return this.jwtService.signAsync(payload, {
      secret: this.configService.get('jwt.refresh_key'),
      expiresIn: this.configService.get('jwt.refresh_ex'),
    });
  }
}
