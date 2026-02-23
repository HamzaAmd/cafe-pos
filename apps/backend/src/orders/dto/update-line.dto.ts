import { IsInt, IsOptional, IsPositive, IsString } from 'class-validator';

export class UpdateLineDto {
  @IsOptional()
  @IsInt()
  @IsPositive()
  qty?: number;

  @IsOptional()
  @IsString()
  note?: string;
}
