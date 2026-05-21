import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../modules/users/models/user.model';
import * as bcrypt from 'bcrypt';
import { UserRoles } from '@/core/constants/constants';

@Injectable()
export class SeederService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeederService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  async onApplicationBootstrap() {
    await this.seedAdmin();
  }

  private async seedAdmin() {
    const existing = await this.userModel.findOne({ role: UserRoles.admin });
    if (existing) return;
    await this.userModel.create({
      name: 'Kebyu',
      email: 'kebyu001@gmail.com',
      password: await bcrypt.hash('Admin@123', 10),
      role: UserRoles.admin,
    });

    this.logger.log('✅ Admin seeding: admin@carservice.uz / Admin@123');
  }
}
