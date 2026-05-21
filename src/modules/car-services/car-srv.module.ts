import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CarService, CarSrvSchema } from './models/car-srv.model';
import { CarSrvController } from './car-srv.controller';
import { CarSrvService } from './car-srv.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CarService.name, schema: CarSrvSchema },
    ]),
  ],
  controllers: [CarSrvController],
  providers: [CarSrvService],
})
export class CarSrvModule {}
