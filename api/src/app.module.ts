import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth/auth.controller';
import { AuthGuard } from './auth/auth.guard';
import { AuthService } from './auth/auth.service';
import {
  EntriesController,
  PublicController,
} from './entries/entries.controller';
import { PrismaService } from './prisma.service';
import { UsersController } from './users/users.controller';

@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [
    AuthController,
    PublicController,
    EntriesController,
    UsersController,
  ],
  providers: [PrismaService, AuthService, AuthGuard],
})
export class AppModule {}
