import { Protected } from '@/common/decorators/protected.decorator';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRoles } from '@/core/constants/constants';
import {
  Controller,
  Delete,
  FileTypeValidator,
  Get,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Patch,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { UsersService } from './user.service';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';

@Controller('api/users')
export class UserController {
  constructor(private readonly service: UsersService) {}

  @Protected(true)
  @Roles([UserRoles.admin])
  @Get()
  async getAll() {
    return this.service.getAll();
  }

  @Protected(true)
  @Roles([UserRoles.user, UserRoles.admin])
  @Get('me')
  async getMe(@Req() req: Request & { user: any }) {
    return this.service.getById(req.user.id);
  }

  @Protected(true)
  @Roles([UserRoles.user, UserRoles.admin])
  @Patch('/:id/profile-image')
  @UseInterceptors(FileInterceptor('image'))
  async updateProfile(
    @Param('id', ParseObjectIdPipe) id: string,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: true,
        validators: [
          new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }),
          new FileTypeValidator({ fileType: /image\/(jpeg|png|gif|webp)/ }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.service.updateProfile(id, file);
  }

  @Protected(true)
  @Roles([UserRoles.user, UserRoles.admin])
  @Delete('/:id/profile-image')
  async deleteProfile(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.deleteProfile(id);
  }
}
