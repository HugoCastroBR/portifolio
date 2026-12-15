import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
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
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
} from 'class-validator';
import type { Prisma } from '@prisma/client';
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
    example: 'https://res.cloudinary.com/demo/image/upload/projeto.webp',
  })
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  imageUrl?: string;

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
  imageUrl: d.imageUrl || null,
  tags: d.tags ?? '',
  startDate: d.startDate || null,
  endDate: d.endDate || null,
  published: d.published ?? true,
});

const PUBLIC_CATEGORIES = {
  experience: 'EXPERIENCE',
  project: 'PROJECT',
  course: 'COURSE',
} as const;

const ENTRY_SORT_FIELDS = [
  'title',
  'org',
  'startDate',
  'endDate',
  'createdAt',
] as const;
const SORT_DIRECTIONS = ['asc', 'desc'] as const;

type EntrySortField = (typeof ENTRY_SORT_FIELDS)[number];
type SortDirection = (typeof SORT_DIRECTIONS)[number];

function isEntrySortField(value: string): value is EntrySortField {
  return (ENTRY_SORT_FIELDS as readonly string[]).includes(value);
}

function isSortDirection(value: string): value is SortDirection {
  return (SORT_DIRECTIONS as readonly string[]).includes(value);
}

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
      where: {
        published: true,
        type: { in: ['EXPERIENCE', 'PROJECT', 'COURSE'] },
      },
      orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
    });
    return { owner: owner?.name ?? null, entries };
  }

  @Get(':category')
  @ApiOperation({
    summary: 'Listar itens publicados de uma categoria',
    description:
      'Categorias: experience, project ou course. Ordene com orderby e order.',
  })
  @ApiParam({
    name: 'category',
    enum: Object.keys(PUBLIC_CATEGORIES),
    example: 'experience',
  })
  @ApiQuery({
    name: 'orderby',
    required: false,
    enum: ENTRY_SORT_FIELDS,
    description: 'Campo de ordenação. orderBy também é aceito.',
  })
  @ApiQuery({
    name: 'orderBy',
    required: false,
    enum: ENTRY_SORT_FIELDS,
    description: 'Alias de orderby.',
  })
  @ApiQuery({
    name: 'order',
    required: false,
    enum: SORT_DIRECTIONS,
    description: 'Direção: asc ou desc. Padrão: desc.',
  })
  @ApiOkResponse({ type: EntryModel, isArray: true })
  async byCategory(
    @Param('category') category: string,
    @Query('orderby') orderby?: string,
    @Query('order') order?: string,
    @Query('orderBy') orderBy?: string,
  ) {
    const type = Object.entries(PUBLIC_CATEGORIES).find(
      ([slug]) => slug === category.toLowerCase(),
    )?.[1];
    if (!type) {
      throw new BadRequestException(
        `Categoria inválida. Use: ${Object.keys(PUBLIC_CATEGORIES).join(', ')}.`,
      );
    }

    const field = orderBy ?? orderby ?? 'startDate';
    if (!isEntrySortField(field)) {
      throw new BadRequestException(
        `orderby inválido. Use: ${ENTRY_SORT_FIELDS.join(', ')}.`,
      );
    }

    const direction = (order ?? 'desc').toLowerCase();
    if (!isSortDirection(direction)) {
      throw new BadRequestException('order deve ser asc ou desc.');
    }

    const orderByClause: Prisma.EntryOrderByWithRelationInput[] = [
      { [field]: direction },
    ];
    if (field !== 'createdAt') orderByClause.push({ createdAt: 'desc' });
    orderByClause.push({ id: 'asc' });

    return this.db.entry.findMany({
      where: { type, published: true },
      orderBy: orderByClause,
    });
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
