import { IsMongoId, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class UpdateCarSrvDto {
  @IsMongoId()
  id: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  name: string;
}
