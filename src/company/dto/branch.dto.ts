import { Expose } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

class BranchDto {
  @Expose()
  @IsNotEmpty()
  @IsString()
  readonly name: string;

  @Expose()
  @IsNotEmpty()
  @IsEmail()
  readonly email: string;

  @Expose()
  @IsOptional()
  @IsString()
  readonly phone?: string;

  @Expose()
  @IsNotEmpty()
  @IsString()
  readonly password: string;
}

export { BranchDto };
