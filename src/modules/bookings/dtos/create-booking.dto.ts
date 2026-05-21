import { IsMongoId, IsNotEmpty } from 'class-validator';

export class CreateBookingDto {
  @IsNotEmpty()
  @IsMongoId()
  service_id: string;
}
