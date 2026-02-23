import { IsInt, IsPositive } from 'class-validator';

export class TransferTableDto {
  @IsInt()
  @IsPositive()
  newTableId: number;
}
