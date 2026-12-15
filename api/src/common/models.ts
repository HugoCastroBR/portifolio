/* eslint-disable prettier/prettier */
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const ROLES = ['ADMIN', 'EDITOR', 'USER'];
export const ENTRY_TYPES = ['EXPERIENCE', 'PROJECT', 'COURSE'];

export class ErrorModel {
  @ApiProperty({ example: 401 })
  statusCode: number | undefined;

  @ApiProperty({
    example: 'Faça login para continuar.',
    description: 'Texto do erro. Em erros de validação, vem uma lista de textos.',
  })
  message: string | undefined;

  @ApiProperty({ example: 'Unauthorized' })
    error!: string;
}

export class UserModel {
  @ApiProperty({ example: 'cm4x0k2yz0000abcd1234efgh' })
    id!: string;

  @ApiProperty({ example: 'Hugo Castro' })
    name!: string;

  @ApiProperty({ example: 'hugo@email.com' })
    email!: string;
  @ApiProperty({ enum: ROLES, example: 'USER' })
    role!: string;
}

export class UserListModel extends UserModel {
  @ApiProperty({ example: '2026-12-14T17:00:00.000Z' })
    createdAt!: string;
}

export class SessionModel {
  @ApiProperty({ description: 'Token JWT. Cole no botão Authorize do Swagger.' })
    token!: string;

  @ApiProperty({ type: UserModel })
    user!: UserModel;
}

export class EntryModel {
  @ApiProperty({ example: 'cm4x0k2yz0000abcd1234efgh' })
    id!: string;

  @ApiProperty({ enum: ENTRY_TYPES, example: 'EXPERIENCE' })
    type!: string;

  @ApiProperty({ example: 'Desenvolvedor Full Stack' })
    title!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Empresa X' })
    org!: string | null;

  @ApiProperty({
        type: String,
        nullable: true,
        example: 'Desenvolvimento de APIs e interfaces web.',
    })
    description!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'https://github.com/usuario/projeto' })
    url!: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'https://res.cloudinary.com/demo/image/upload/projeto.webp',
  })
    imageUrl!: string | null;

  @ApiProperty({ example: 'React, NestJS, Prisma', description: 'Tecnologias separadas por vírgula' })
    tags!: string;

  @ApiProperty({ type: String, nullable: true, example: '2024-03', description: 'Formato AAAA-MM' })
    startDate!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '2025-01', description: 'Vazio = em andamento' })
    endDate!: string | null;

  @ApiProperty({ example: true, description: 'false = rascunho, não aparece no site' })
    published!: boolean;

  @ApiProperty({ example: '2026-12-14T17:00:00.000Z' })
    createdAt!: string;
}

export class PublicModel {
  @ApiProperty({ type: String, nullable: true, example: 'Hugo Castro', description: 'Nome do primeiro Admin' })
    owner!: string | null;

  @ApiProperty({ type: [EntryModel] })
    entries!: EntryModel[];
}