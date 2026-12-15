import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Libera o site (porta 3000) para conversar com a API
  app.enableCors({ origin: 'http://localhost:3000' });
  // Rejeita dados inválidos e descarta campos que não existem no DTO
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

  // Swagger: documentação interativa em http://localhost:3001/docs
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

  await app.listen(3001);
}
bootstrap();
