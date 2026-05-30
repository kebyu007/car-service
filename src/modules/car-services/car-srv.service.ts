import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { CarService } from './models/car-srv.model';
import { Model } from 'mongoose';

@Injectable()
export class CarSrvService {
  constructor(
    @InjectModel(CarService.name) private readonly model: Model<CarService>,
  ) {}

  async getAll() {
    const services = await this.model.find();

    return {
      success: true,
      data: services,
    };
  }

  async create(name: string) {
    const existing = await this.model.findOne({ name });

    if (existing) {
      throw new ConflictException('Service already exists');
    }

    await this.model.create({ name });
    return { success: true };
  }

  async update(id: string, name: string) {
    const existing = await this.model.findById(id);

    if (!existing) {
      throw new NotFoundException('Service not found');
    }

    await this.model.updateOne({ _id: id }, { name });
    return { success: true };
  }

  async delete(id: string) {
    const existing = await this.model.findOneAndDelete({ _id: id });

    if (!existing) {
      throw new NotFoundException('Service not found');
    }

    return { success: true };
  }
}
