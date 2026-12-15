/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorModel, SessionModel, UserModel } from '../common/models';
import { LoginDto, RegisterDto } from './auth.dto';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('register')
  @ApiOperation({
    summary: 'Criar conta',
    description:
      'A primeira conta criada vira ADMIN. As demais começam como USER.',
  })
  @ApiCreatedResponse({
    type: SessionModel,
    description: 'Conta criada. Já devolve o token de login.',
  })
  @ApiBadRequestResponse({
    type: ErrorModel,
    description: 'Dados inválidos (e-mail ou senha fora do formato).',
  })
  @ApiConflictResponse({
    type: ErrorModel,
    description: 'Este e-mail já tem conta.',
  })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @ApiOperation({
    summary: 'Entrar',
    description: 'Devolve um token válido por 7 dias.',
  })
  @ApiCreatedResponse({
    type: SessionModel,
    description: 'Login feito. Devolve o token.',
  })
  @ApiBadRequestResponse({ type: ErrorModel, description: 'Dados inválidos.' })
  @ApiUnauthorizedResponse({
    type: ErrorModel,
    description: 'E-mail ou senha incorretos.',
  })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Quem sou eu',
    description: 'Devolve os dados de quem está logado.',
  })
  @ApiOkResponse({ type: UserModel })
  @ApiUnauthorizedResponse({
    type: ErrorModel,
    description: 'Sem token ou token expirado.',
  })
  me(@Req() req: any) {
    const { id, name, email, role } = req.user;
    return { id, name, email, role };
  }
}
