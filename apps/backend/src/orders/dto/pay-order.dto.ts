import { IsIn, IsString } from 'class-validator';

export class PayOrderDto {
  @IsString()
  @IsIn(['cash', 'card'])
  paymentMethod: 'cash' | 'card';
}
