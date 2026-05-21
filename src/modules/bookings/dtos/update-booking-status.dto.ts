import { IsEnum } from 'class-validator';
import { BookingStatus } from '../models/booking.model';

export class UpdateBookingStatusDto {
  @IsEnum(BookingStatus)
  status: BookingStatus;
}
