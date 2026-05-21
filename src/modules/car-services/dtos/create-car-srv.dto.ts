import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CreateCarSrvDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  name: string;
}
