import { IsNotEmpty, IsString, MinLength } from 'class-validator';

// id is taken from the URL param, so we only need name in the body
export class UpdateCarSrvDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  name: string;
}
