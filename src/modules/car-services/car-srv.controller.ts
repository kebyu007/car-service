import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CarSrvService } from './car-srv.service';

// ─── API controller (JSON) ───────────────────────────────────────────────────
// /api/services prefix ishlatiladi, PagesController bilan GET / konflikti yo'q

@Controller('api/services')
export class CarSrvController {
  constructor(private readonly service: CarSrvService) {}

  @Get()
  async getAll() {
    return await this.service.getAll();
  }

  @Post()
  async create(@Body('name') name: string) {
    return await this.service.create(name);
  }

  @Put()
  async update(@Body('name') name: string) {
    return await this.service.update(name);
  }

  @Delete()
  async delete(@Query('id') id: string) {
    return await this.service.delete(id);
  }
}
