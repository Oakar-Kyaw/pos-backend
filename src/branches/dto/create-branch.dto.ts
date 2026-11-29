import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateBranchDto {
  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => String(value).trim())
  readonly name: string;

  @IsNotEmpty()
  @IsEmail()
  @Transform(({ value }) => String(value).trim().toLowerCase())
  readonly email: string;

  @IsNotEmpty()
  @IsString()
  readonly password: string;

  @IsOptional()
  @IsString()
  readonly phone?: string;

  @IsOptional()
  @IsString()
  readonly address?: string;

  @IsOptional()
  @IsString()
  readonly latitude?: string;

  @IsOptional()
  @IsString()
  readonly longitude?: string;
}
