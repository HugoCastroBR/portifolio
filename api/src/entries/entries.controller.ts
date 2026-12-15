import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProperty,
  ApiPropertyOptional,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import {
  ENTRY_TYPES,
  EntryModel,
  ErrorModel,
  PublicModel,
} from '../common/models';
import { PrismaService } from '../prisma.service';

export class EntryDto {
  @ApiProperty({
    enum: ENTRY_TYPES,
    example: 'EXPERIENCE',
    description: 'Em qual seção do portfólio o item aparece',
  })
  @IsIn(ENTRY_TYPES)
  type!: string;

  @ApiProperty({ example: 'Desenvolvedor Full Stack' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiPropertyOptional({
    example: 'Empresa X',
    description: 'Empresa ou instituição',
  })
  @IsOptional()
  @IsString()
  org?: string;

  @ApiPropertyOptional({ example: 'Desenvolvimento de APIs e interfaces web.' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'https://github.com/usuario/projeto' })
  @IsOptional()
  @IsString()
  url?: string;

  @ApiPropertyOptional({
    example: 'React, NestJS, Prisma',
    description: 'Tecnologias separadas por vírgula',
  })
  @IsOptional()
  @IsString()
  tags?: string;

  @ApiPropertyOptional({ example: '2024-03', description: 'Formato AAAA-MM' })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2025-01',
    description: 'Deixe vazio se ainda estiver em andamento',
  })
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiPropertyOptional({
    example: true,
    default: true,
    description: 'false = rascunho (não aparece no site)',
  })
  @IsOptional()
  @IsBoolean()
  published?: boolean;
}

// Troca textos vazios por null antes de salvar
const toData = (d: EntryDto) => ({
  type: d.type,
  title: d.title,
  org: d.org || null,
  description: d.description || null,
  url: d.url || null,
  tags: d.tags ?? '',
  startDate: d.startDate || null,
  endDate: d.endDate || null,
  published: d.published ?? true,
});

// Rota pública: o site usa para montar a página inicial
@ApiTags('Público')
@Controller('public')
export class PublicController {
  constructor(private db: PrismaService) {}

  @Get()
  @ApiOperation({
    summary: 'Dados da página inicial',
    description:
      'Sem login. Devolve o nome do dono do portfólio e só os itens publicados.',
  })
  @ApiOkResponse({ type: PublicModel })
  async data() {
    const owner = await this.db.user.findFirst({
      where: { role: 'ADMIN' },
      orderBy: { createdAt: 'asc' },
      select: { name: true },
    });
    const entries = await this.db.entry.findMany({
      where: { published: true },
      orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
    });
    return { owner: owner?.name ?? null, entries };
  }
}

// Rotas do painel: só Admin e Editor
@ApiTags('Itens do portfólio')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  type: ErrorModel,
  description: 'Sem token ou token expirado.',
})
@ApiForbiddenResponse({
  type: ErrorModel,
  description: 'Precisa ser ADMIN ou EDITOR.',
})
@UseGuards(AuthGuard)
@Roles('ADMIN', 'EDITOR')
@Controller('entries')
export class EntriesController {
  constructor(private db: PrismaService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar todos os itens',
    description: 'Inclui os rascunhos.',
  })
  @ApiOkResponse({ type: EntryModel, isArray: true })
  list() {
    return this.db.entry.findMany({
      orderBy: [{ type: 'asc' }, { startDate: 'desc' }],
    });
  }

  @Post()
  @ApiOperation({ summary: 'Criar item' })
  @ApiCreatedResponse({ type: EntryModel })
  @ApiBadRequestResponse({ type: ErrorModel, description: 'Dados inválidos.' })
  create(@Body() dto: EntryDto) {
    return this.db.entry.create({ data: toData(dto) });
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Editar item',
    description: 'Envie o item completo com as mudanças.',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do item',
    example: 'cm4x0k2yz0000abcd1234efgh',
  })
  @ApiOkResponse({ type: EntryModel })
  @ApiBadRequestResponse({ type: ErrorModel, description: 'Dados inválidos.' })
  update(@Param('id') id: string, @Body() dto: EntryDto) {
    return this.db.entry.update({ where: { id }, data: toData(dto) });
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Excluir item' })
  @ApiParam({
    name: 'id',
    description: 'ID do item',
    example: 'cm4x0k2yz0000abcd1234efgh',
  })
  @ApiOkResponse({
    type: EntryModel,
    description: 'Devolve o item que foi excluído.',
  })
  remove(@Param('id') id: string) {
    return this.db.entry.delete({ where: { id } });
  }
}
