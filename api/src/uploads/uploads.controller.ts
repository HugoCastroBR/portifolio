import { Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { UploadsService } from './uploads.service';

@ApiTags('Uploads')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Roles('ADMIN', 'EDITOR')
@Controller('uploads')
export class UploadsController {
  constructor(private uploads: UploadsService) {}

  @Post('signature')
  @ApiOperation({
    summary: 'Gerar assinatura temporária para upload de imagem no Cloudinary',
  })
  signature() {
    return this.uploads.createSignature();
  }
}
