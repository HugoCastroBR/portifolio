import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProperty,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { ErrorModel, ROLES, UserListModel } from '../common/models';
import { PrismaService } from '../prisma.service';

class RoleDto {
  @ApiProperty({
    enum: ROLES,
    example: 'EDITOR',
    description: 'Novo cargo da pessoa',
  })
  @IsIn(ROLES)
  role: string | undefined;
}

const safe = { id: true, name: true, email: true, role: true, createdAt: true };

@ApiTags('Usuários e cargos')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  type: ErrorModel,
  description: 'Sem token ou token expirado.',
})
@ApiForbiddenResponse({
  type: ErrorModel,
  description: 'Só o ADMIN pode usar estas rotas.',
})
@UseGuards(AuthGuard)
@Roles('ADMIN')
@Controller('users')
export class UsersController {
  constructor(private db: PrismaService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar usuários',
    description: 'Nunca mostra a senha.',
  })
  @ApiOkResponse({ type: UserListModel, isArray: true })
  list() {
    return this.db.user.findMany({
      select: safe,
      orderBy: { createdAt: 'asc' },
    });
  }

  @Patch(':id/role')
  @ApiOperation({
    summary: 'Mudar o cargo de um usuário',
    description: 'O Admin não pode mudar o próprio cargo.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do usuário',
    example: 'cm4x0k2yz0000abcd1234efgh',
  })
  @ApiOkResponse({ type: UserListModel })
  @ApiBadRequestResponse({
    type: ErrorModel,
    description: 'Cargo inválido ou tentativa de mudar o próprio cargo.',
  })
  setRole(@Param('id') id: string, @Body() dto: RoleDto, @Req() req: any) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    if (id === req.user.id) {
      throw new BadRequestException('Você não pode mudar o próprio cargo.');
    }
    return this.db.user.update({
      where: { id },
      data: { role: dto.role },
      select: safe,
    });
  }
}
