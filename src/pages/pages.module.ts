import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PagesController } from './pages.controller';
import { Booking, BookingSchema } from '../modules/bookings/models/booking.model';
import { CarService, CarSrvSchema } from '../modules/car-services/models/car-srv.model';
import { User, UserSchema } from '../modules/users/models/user.model';
import { BookingModule } from '../modules/bookings/booking.module';
import { EmailModule } from '../modules/email/email.module';
import { UsersModule } from '../modules/users/user.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Booking.name, schema: BookingSchema },
      { name: CarService.name, schema: CarSrvSchema },
      { name: User.name, schema: UserSchema },
    ]),
    BookingModule,
    EmailModule,
    UsersModule,
  ],
  controllers: [PagesController],
})
export class PagesModule {}
