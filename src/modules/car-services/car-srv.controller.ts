import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { CarSrvService } from './car-srv.service';
import { Protected } from '@/common/decorators/protected.decorator';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRoles } from '@/core/constants/constants';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { CreateCarSrvDto } from './dtos/create-car-srv.dto';
import { UpdateCarSrvDto } from './dtos/update-car-srv.dto';

@Controller('api/services')
export class CarSrvController {
  constructor(private readonly service: CarSrvService) {}

  @Protected(false)
  @Get()
  async getAll() {
    return await this.service.getAll();
  }

  @Protected(true)
  @Roles([UserRoles.admin])
  @Post()
  async create(@Body() dto: CreateCarSrvDto) {
    return await this.service.create(dto.name);
  }

  @Protected(true)
  @Roles([UserRoles.admin])
  @Put(':id')
  async update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateCarSrvDto,
  ) {
    return await this.service.update(id, dto.name);
  }

  @Protected(true)
  @Roles([UserRoles.admin])
  @Delete(':id')
  async delete(@Param('id', ParseObjectIdPipe) id: string) {
    return await this.service.delete(id);
  }
}
