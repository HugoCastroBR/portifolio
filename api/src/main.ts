import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET must be set before starting the API.');
  }

  const allowedOrigins = (process.env.WEB_ORIGINS ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (allowedOrigins.length === 0) {
    throw new Error('WEB_ORIGINS must contain at least one allowed origin.');
  }

  const port = Number(process.env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid TCP port.');
  }

  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: allowedOrigins });
  // Rejeita dados inválidos e descarta campos que não existem no DTO
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

  // Swagger: documentação interativa em http://localhost:<porta>/docs
  const config = new DocumentBuilder()
    .setTitle('API do Portfólio')
    .setDescription(
      'Login, cargos e itens do portfólio (experiências, projetos, cursos e outros).',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config), {
    customSiteTitle: 'API do Portfólio',
    swaggerOptions: { persistAuthorization: true },
  });

  await app.listen(port, '0.0.0.0');
}
void bootstrap();
