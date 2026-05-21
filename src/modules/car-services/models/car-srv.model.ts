import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'car-service', timestamps: true, versionKey: false })
export class CarService {
  @Prop({ unique: true })
  name: string;
}

export const CarSrvSchema = SchemaFactory.createForClass(CarService);
