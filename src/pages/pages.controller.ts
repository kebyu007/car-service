import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  Res,
  Param,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Booking, BookingStatus } from '../modules/bookings/models/booking.model';
import { CarService } from '../modules/car-services/models/car-srv.model';
import { User } from '../modules/users/models/user.model';
import { BookingService } from '../modules/bookings/booking.service';
import { EmailService } from '../modules/email/email.service';
import { UsersService } from '../modules/users/user.service';
import { Protected } from '@/common/decorators/protected.decorator';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRoles } from '@/core/constants/constants';

@Controller()
export class PagesController {
  // In-memory OTP store: userId → { otp, service_id, expiresAt }
  private readonly otpStore = new Map<
    string,
    { otp: string; service_id: string; expiresAt: number }
  >();

  constructor(
    @InjectModel(Booking.name) private readonly bookingModel: Model<Booking>,
    @InjectModel(CarService.name) private readonly carSrvModel: Model<CarService>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly bookingService: BookingService,
    private readonly emailService: EmailService,
    private readonly usersService: UsersService,
  ) {}

  // ─── Auth Pages ─────────────────────────────────────────────────────────────

  @Protected(false)
  @Get('/')
  async homePage(@Req() req: Request & { user: any }, @Res() res: Response) {
    const services = await this.carSrvModel.find().lean();
    return res.render('home', { title: 'Car Service', services, user: req.user || null });
  }

  @Protected(false)
  @Get('register')
  registerPage(@Res() res: Response) {
    return res.render('register', { title: 'Register' });
  }

  @Protected(false)
  @Get('login')
  loginPage(@Res() res: Response) {
    return res.render('login', { title: 'Login' });
  }

  @Protected(false)
  @Get('auth/sign-out')
  signOut(@Res() res: Response) {
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    return res.redirect('/login');
  }

  // ─── User Pages ─────────────────────────────────────────────────────────────

  @Protected(true)
  @Roles([UserRoles.user, UserRoles.admin])
  @Get('bookings')
  async bookingsPage(
    @Req() req: Request & { user: any },
    @Res() res: Response,
  ) {
    const bookings = await this.bookingModel
      .find({ user_id: req.user.id })
      .populate('service_id')
      .lean();
    return res.render('bookings', {
      title: 'My Bookings',
      bookings,
      user: req.user,
    });
  }

  @Protected(true)
  @Roles([UserRoles.user, UserRoles.admin])
  @Get('bookings/new')
  async newBookingPage(
    @Req() req: Request & { user: any },
    @Res() res: Response,
  ) {
    const services = await this.carSrvModel.find().lean();
    return res.render('booking-form', {
      title: 'New Booking',
      services,
      user: req.user,
    });
  }

  @Protected(true)
  @Roles([UserRoles.user, UserRoles.admin])
  @Get('profile')
  async profilePage(
    @Req() req: Request & { user: any },
    @Res() res: Response,
  ) {
    const user = await this.userModel.findById(req.user.id).select('-password').lean();
    return res.render('profile', {
      title: 'Profil',
      user: req.user,
      profile: user,
    });
  }

  // ─── Booking API (OTP flow) ──────────────────────────────────────────────────

  @Protected(true)
  @Roles([UserRoles.user, UserRoles.admin])
  @Post('bookings/request-otp')
  async requestOtp(
    @Req() req: Request & { user: any },
    @Body('service_id') service_id: string,
    @Res() res: Response,
  ) {
    if (!service_id) {
      return res
        .status(400)
        .json({ success: false, message: 'Xizmat turini tanlang' });
    }

    const service = await this.carSrvModel.findById(service_id).lean();
    if (!service) {
      return res
        .status(404)
        .json({ success: false, message: 'Xizmat topilmadi' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    this.otpStore.set(req.user.id, {
      otp,
      service_id,
      expiresAt: Date.now() + 5 * 60 * 1000, // 5 daqiqa
    });

    try {
      await this.emailService.sendOtp(req.user.email, otp);
    } catch {
      // Email yuborilmasa ham davom etadi (development uchun)
      console.warn('OTP email yuborilmadi. OTP:', otp);
    }

    return res.json({
      success: true,
      message: `OTP ${req.user.email} manziliga yuborildi`,
    });
  }

  @Protected(true)
  @Roles([UserRoles.user, UserRoles.admin])
  @Post('bookings')
  async createBooking(
    @Req() req: Request & { user: any },
    @Body() body: { otp: string; service_id: string },
    @Res() res: Response,
  ) {
    const { otp, service_id } = body;
    const stored = this.otpStore.get(req.user.id);

    if (!stored || stored.otp !== otp || Date.now() > stored.expiresAt) {
      return res.status(400).json({
        success: false,
        message: 'OTP kod noto\'g\'ri yoki muddati o\'tgan',
      });
    }

    this.otpStore.delete(req.user.id);

    const booking = await this.bookingService.create(service_id, req.user.id);

    // Tasdiqlash emaili yuborish
    try {
      const service = await this.carSrvModel.findById(service_id).lean();
      if (service) {
        await this.emailService.sendBookingConfirmation(
          req.user.email,
          service.name,
        );
      }
    } catch {
      console.warn('Tasdiqlash emaili yuborilmadi');
    }

    return res.json({
      success: true,
      message: '🎉 Buyurtma muvaffaqiyatli yaratildi! Tasdiq emaili yuborildi.',
      data: booking,
    });
  }

  // ─── Admin Pages ─────────────────────────────────────────────────────────────

  @Protected(true)
  @Roles([UserRoles.admin])
  @Get('admin')
  async adminDashboard(
    @Req() req: Request & { user: any },
    @Res() res: Response,
  ) {
    const bookings = await this.bookingModel
      .find()
      .populate('user_id service_id')
      .lean();

    const stats = {
      total: bookings.length,
      pending: bookings.filter((b) => b.status === BookingStatus.pending).length,
      confirmed: bookings.filter((b) => b.status === BookingStatus.confirmed).length,
      done: bookings.filter((b) => b.status === BookingStatus.done).length,
    };

    return res.render('admin-dashboard', {
      title: 'Admin Dashboard',
      bookings,
      stats,
      user: req.user,
      isAdmin: true,
    });
  }

  @Protected(true)
  @Roles([UserRoles.admin])
  @Post('admin/bookings/:id/status')
  async updateBookingStatus(
    @Param('id') id: string,
    @Body('status') status: BookingStatus,
    @Res() res: Response,
  ) {
    const booking = await this.bookingModel.findByIdAndUpdate(
      id,
      { status },
      { new: true },
    );

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: 'Buyurtma topilmadi' });
    }

    return res.json({
      success: true,
      message: `Holat "${status}" ga o'zgartirildi`,
    });
  }
}
