import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'Hugo Castro', minLength: 2 })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ example: 'hugo@email.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'minhasenha123', minLength: 6, format: 'password' })
  @IsString()
  @MinLength(6)
  password!: string;
}

export class LoginDto {
  @ApiProperty({ example: 'hugo@email.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'minhasenha123', format: 'password' })
  @IsString()
  password!: string;
}
