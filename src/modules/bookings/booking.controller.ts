import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { BookingService } from './booking.service';
import { Protected } from '@/common/decorators/protected.decorator';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRoles } from '@/core/constants/constants';
import { CreateBookingDto } from './dtos/create-booking.dto';
import { UpdateBookingStatusDto } from './dtos/update-booking-status.dto';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { Request } from 'express';

// ─── API controller (JSON) ──────────────────────────────────────────────────
// Prefix /api/bookings dan foydalanadi, PagesController bilan konflikt yo'q

@Controller('api/bookings')
export class BookingController {
  constructor(private readonly service: BookingService) {}

  @Protected(true)
  @Roles([UserRoles.user, UserRoles.admin])
  @Get()
  getMyBookings(@Req() req: Request & { user: any }) {
    return this.service.getBookingByUser(req.user.id);
  }

  @Protected(true)
  @Roles([UserRoles.admin])
  @Get('all')
  getAll() {
    return this.service.getAll();
  }

  @Protected(true)
  @Roles([UserRoles.user, UserRoles.admin])
  @Post()
  create(@Body() dto: CreateBookingDto, @Req() req: Request & { user: any }) {
    return this.service.create(dto.service_id, req.user.id);
  }

  @Protected(true)
  @Roles([UserRoles.admin])
  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateBookingStatusDto,
  ) {
    return this.service.updateStatus(id, dto.status);
  }
}
