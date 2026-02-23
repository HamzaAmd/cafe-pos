import { IsInt, IsOptional, IsPositive, IsString } from 'class-validator';

export class AddLineDto {
  @IsInt()
  @IsPositive()
  productId: number;

  @IsInt()
  @IsPositive()
  qty: number;

  @IsOptional()
  @IsString()
  note?: string;
}
