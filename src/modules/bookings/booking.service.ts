import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Booking, BookingStatus } from './models/booking.model';

@Injectable()
export class BookingService {
  constructor(@InjectModel(Booking.name) private readonly model: Model<Booking>) {}

  async getAll() {
    return { success: true, data: await this.model.find().populate('user_id service_id') };
  }

  async getBookingByUser(userId: string) {
    return { success: true, data: await this.model.find({ user_id: userId }).populate('service_id') };
  }

  async create(service_id: string, userId: string) {
    const booking = await this.model.create({ user_id: userId, service_id, status: BookingStatus.pending });
    return { success: true, data: booking };
  }

  async updateStatus(id: string, status: BookingStatus) {
    const booking = await this.model.findByIdAndUpdate(id, { status }, { new: true });
    if (!booking) throw new NotFoundException('Booking not found');
    return { success: true, data: booking };
  }
}
