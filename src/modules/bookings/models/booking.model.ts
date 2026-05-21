// booking.schema.ts
import { CarService } from '@/modules/car-services/models/car-srv.model';
import { User } from '@/modules/users/models/user.model';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BookingDocument = Booking & Document;

export enum BookingStatus {
  pending = 'pending',
  confirmed = 'confirmed',
  done = 'done',
}

@Schema({ collection: 'booking', timestamps: true, versionKey: false })
export class Booking {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true })
  user_id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: CarService.name, required: true })
  service_id: Types.ObjectId;

  @Prop({ type: Date, required: true, default: Date.now() })
  date: Date;

  @Prop({
    type: String,
    enum: BookingStatus,
    default: BookingStatus.pending,
  })
  status: BookingStatus;
}

export const BookingSchema = SchemaFactory.createForClass(Booking);
