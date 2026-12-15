import {
  BadRequestException,
  Body,
  Controller,
  ConflictException,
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
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import {
  IsEmail,
  IsIn,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import type { Request } from 'express';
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

export class UpdateUserDto {
  @ApiProperty({ required: false, example: 'Hugo Castro' })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name?: string;

  @ApiProperty({ required: false, example: 'hugo@email.com' })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @ApiProperty({ required: false, minLength: 8, maxLength: 128 })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password?: string;

  @ApiProperty({ required: false, enum: ROLES })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsIn(ROLES)
  role?: string;
}

type AuthenticatedRequest = Request & {
  user: { id: string; role: string };
};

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
  setRole(
    @Param('id') id: string,
    @Body() dto: RoleDto,
    @Req() req: AuthenticatedRequest,
  ) {
    if (id === req.user.id) {
      throw new BadRequestException('Você não pode mudar o próprio cargo.');
    }
    return this.db.user.update({
      where: { id },
      data: { role: dto.role },
      select: safe,
    });
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Editar os dados de um usuário',
    description:
      'Somente ADMIN. Senha é opcional e nunca é devolvida. O Admin não pode alterar o próprio cargo.',
  })
  @ApiParam({ name: 'id', description: 'ID do usuário' })
  @ApiOkResponse({ type: UserListModel })
  @ApiBadRequestResponse({ type: ErrorModel })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @Req() req: AuthenticatedRequest,
  ) {
    if (
      dto.name === undefined &&
      dto.email === undefined &&
      dto.password === undefined &&
      dto.role === undefined
    ) {
      throw new BadRequestException(
        'Informe ao menos um campo para atualizar.',
      );
    }
    if (dto.name !== undefined && dto.name.trim().length < 2) {
      throw new BadRequestException('O nome deve ter pelo menos 2 caracteres.');
    }

    if (dto.role !== undefined && id === req.user.id) {
      throw new BadRequestException('Você não pode mudar o próprio cargo.');
    }

    const data: Prisma.UserUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();
      const existing = await this.db.user.findUnique({ where: { email } });
      if (existing && existing.id !== id) {
        throw new ConflictException('Este e-mail já está em uso.');
      }
      data.email = email;
    }
    if (dto.password !== undefined) {
      data.password = await bcrypt.hash(dto.password, 10);
    }
    if (dto.role !== undefined) data.role = dto.role;

    try {
      return await this.db.user.update({
        where: { id },
        data,
        select: safe,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Este e-mail já está em uso.');
      }
      throw error;
    }
  }
}
