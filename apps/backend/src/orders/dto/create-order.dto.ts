import { IsInt, IsOptional, IsPositive } from 'class-validator';

export class CreateOrderDto {
  @IsOptional()
  @IsInt()
  @IsPositive()
  tableId?: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  userId?: number;
}
