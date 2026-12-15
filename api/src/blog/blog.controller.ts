import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOperation,
  ApiProperty,
  ApiPropertyOptional,
  ApiTags,
} from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';
import type { Request } from 'express';
import sanitizeHtml from 'sanitize-html';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { PrismaService } from '../prisma.service';

const CONTENT_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'h1',
  'h2',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'a',
  'img',
  'hr',
];

export function sanitizePostContent(content: string) {
  return sanitizeHtml(content, {
    allowedTags: CONTENT_TAGS,
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      img: ['src', 'alt', 'title', 'width', 'height'],
    },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowedSchemesByTag: { img: ['https'] },
    transformTags: {
      a: sanitizeHtml.simpleTransform(
        'a',
        { rel: 'noopener noreferrer' },
        true,
      ),
    },
  });
}

export function estimateReadingMinutes(content: string) {
  const text = content
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:[a-z]+|#\d+|#x[\da-f]+);/gi, ' ')
    .trim();
  const wordCount = text ? text.split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(wordCount / 200));
}

function slugBase(title: string) {
  return (
    title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'post'
  );
}

type RequestWithUser = Request & {
  user: { id: string; name: string };
};

export class BlogPostDto {
  @ApiProperty({ example: 'Construindo um portfolio moderno' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(140)
  title!: string;

  @ApiPropertyOptional({ example: 'Uma introdução ao projeto.' })
  @IsOptional()
  @IsString()
  @MaxLength(280)
  excerpt?: string;

  @ApiProperty({ example: '<h2>Introdução</h2><p>Texto do artigo.</p>' })
  @IsString()
  @IsNotEmpty()
  content!: string;

  @ApiPropertyOptional({
    example: 'https://res.cloudinary.com/demo/image/upload/capa.webp',
  })
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  coverImageUrl?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  published?: boolean;
}

export class BlogCommentDto {
  @ApiProperty({ example: 'Muito bom, obrigado por compartilhar!' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1200)
  content!: string;
}

function withCounts<T extends { _count: { comments: number; likes: number } }>(
  post: T,
) {
  const { _count, ...data } = post;
  return {
    ...data,
    commentCount: _count.comments,
    likeCount: _count.likes,
  };
}

@ApiTags('Blog público')
@Controller('blog')
export class BlogPublicController {
  constructor(private db: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Listar publicações publicadas' })
  async list() {
    const posts = await this.db.blogPost.findMany({
      where: { published: true },
      include: { _count: { select: { comments: true, likes: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
    return posts.map(withCounts);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Ler uma publicação pelo slug' })
  async get(@Param('slug') slug: string) {
    const post = await this.db.blogPost.findFirst({
      where: { slug, published: true },
      include: { _count: { select: { comments: true, likes: true } } },
    });
    if (!post) throw new NotFoundException('Publicação não encontrada.');
    return withCounts(post);
  }

  @Get(':slug/comments')
  @ApiOperation({ summary: 'Listar comentários de uma publicação' })
  async comments(@Param('slug') slug: string) {
    await this.getPublishedPost(slug);
    return this.db.blogComment.findMany({
      where: { post: { slug, published: true } },
      select: {
        id: true,
        content: true,
        createdAt: true,
        author: { select: { name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  @Post(':slug/comments')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiCreatedResponse({ description: 'Comentário criado.' })
  async addComment(
    @Param('slug') slug: string,
    @Body() dto: BlogCommentDto,
    @Req() req: RequestWithUser,
  ) {
    const post = await this.getPublishedPost(slug);
    const content = dto.content.trim();
    if (!content) throw new BadRequestException('Escreva um comentário.');
    return this.db.blogComment.create({
      data: { content, postId: post.id, authorId: req.user.id },
      select: {
        id: true,
        content: true,
        createdAt: true,
        author: { select: { name: true } },
      },
    });
  }

  @Get(':slug/like')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consultar se a pessoa curtiu a publicação' })
  async likeStatus(@Param('slug') slug: string, @Req() req: RequestWithUser) {
    const post = await this.getPublishedPost(slug);
    const [liked, likeCount] = await Promise.all([
      this.db.blogLike.findUnique({
        where: { postId_userId: { postId: post.id, userId: req.user.id } },
        select: { id: true },
      }),
      this.db.blogLike.count({ where: { postId: post.id } }),
    ]);
    return { liked: !!liked, likeCount };
  }

  @Put(':slug/like')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Curtir uma publicação' })
  async like(@Param('slug') slug: string, @Req() req: RequestWithUser) {
    const post = await this.getPublishedPost(slug);
    await this.db.blogLike.upsert({
      where: { postId_userId: { postId: post.id, userId: req.user.id } },
      update: {},
      create: { postId: post.id, userId: req.user.id },
    });
    const likeCount = await this.db.blogLike.count({
      where: { postId: post.id },
    });
    return { liked: true, likeCount };
  }

  @Delete(':slug/like')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remover curtida de uma publicação' })
  async unlike(@Param('slug') slug: string, @Req() req: RequestWithUser) {
    const post = await this.getPublishedPost(slug);
    await this.db.blogLike.deleteMany({
      where: { postId: post.id, userId: req.user.id },
    });
    const likeCount = await this.db.blogLike.count({
      where: { postId: post.id },
    });
    return { liked: false, likeCount };
  }

  private async getPublishedPost(slug: string) {
    const post = await this.db.blogPost.findFirst({
      where: { slug, published: true },
      select: { id: true },
    });
    if (!post) throw new NotFoundException('Publicação não encontrada.');
    return post;
  }
}

@ApiTags('Administração do blog')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Roles('ADMIN', 'EDITOR')
@Controller('admin/blog')
export class BlogAdminController {
  constructor(private db: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Listar todas as publicações, inclusive rascunhos' })
  async list() {
    const posts = await this.db.blogPost.findMany({
      include: { _count: { select: { comments: true, likes: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    return posts.map(withCounts);
  }

  @Post()
  @ApiOperation({ summary: 'Criar publicação' })
  @ApiCreatedResponse({ description: 'Publicação criada.' })
  async create(@Body() dto: BlogPostDto) {
    const content = this.cleanContent(dto.content);
    const slug = await this.uniqueSlug(dto.title);
    return this.db.blogPost.create({
      data: {
        title: dto.title.trim(),
        slug,
        excerpt: this.getExcerpt(dto.excerpt, content),
        content,
        coverImageUrl: dto.coverImageUrl || null,
        readingMinutes: estimateReadingMinutes(content),
        published: dto.published ?? false,
      },
    });
  }

  @Put(':id')
  @ApiOperation({ summary: 'Editar publicação' })
  async update(@Param('id') id: string, @Body() dto: BlogPostDto) {
    const current = await this.db.blogPost.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Publicação não encontrada.');
    const content = this.cleanContent(dto.content);
    const slug = await this.uniqueSlug(dto.title, id);
    return this.db.blogPost.update({
      where: { id },
      data: {
        title: dto.title.trim(),
        slug,
        excerpt: this.getExcerpt(dto.excerpt, content),
        content,
        coverImageUrl: dto.coverImageUrl || null,
        readingMinutes: estimateReadingMinutes(content),
        published: dto.published ?? current.published,
      },
    });
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Excluir publicação' })
  async remove(@Param('id') id: string) {
    return this.db.blogPost.delete({ where: { id } });
  }

  private cleanContent(content: string) {
    const clean = sanitizePostContent(content);
    const text = clean
      .replace(/<[^>]*>/g, '')
      .replace(/&(?:[a-z]+|#\d+|#x[\da-f]+);/gi, ' ')
      .trim();
    if (!text) {
      throw new BadRequestException('A publicação precisa ter texto.');
    }
    return clean;
  }

  private getExcerpt(excerpt: string | undefined, content: string) {
    const value = excerpt?.trim();
    if (value) return value;
    return content
      .replace(/<[^>]*>/g, ' ')
      .replace(/&(?:[a-z]+|#\d+|#x[\da-f]+);/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 240);
  }

  private async uniqueSlug(title: string, exceptId?: string) {
    const base = slugBase(title);
    let slug = base;
    let suffix = 2;
    while (true) {
      const current = await this.db.blogPost.findUnique({ where: { slug } });
      if (!current || current.id === exceptId) return slug;
      slug = `${base}-${suffix++}`;
    }
  }
}
