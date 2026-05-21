import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: this.config.getOrThrow<string>('GOOGLE_APP_EMAIL'),
        pass: this.config.getOrThrow<string>('GOOGLE_APP_PASS'),
      },
    });
  }

  async sendOtp(to: string, otp: string): Promise<void> {
    await this.transporter.sendMail({
      from: `"Car Service" <${this.config.get('GOOGLE_APP_EMAIL')}>`,
      to,
      subject: 'Your OTP Code',
      html: `<p>Your OTP code is: <strong style="font-size:24px;">${otp}</strong></p><p>Valid for 5 minutes.</p>`,
    });
  }

  async sendBookingConfirmation(to: string, serviceName: string): Promise<void> {
    await this.transporter.sendMail({
      from: `"Car Service" <${this.config.get('GOOGLE_APP_EMAIL')}>`,
      to,
      subject: 'Booking Confirmed',
      html: `<h2>Booking Confirmed!</h2><p>Your booking for <strong>${serviceName}</strong> has been created successfully.</p>`,
    });
  }
}
