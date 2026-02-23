import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { AddLineDto } from './dto/add-line.dto';
import { UpdateLineDto } from './dto/update-line.dto';
import { PayOrderDto } from './dto/pay-order.dto';
import { TransferTableDto } from './dto/transfer-table.dto';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // POST /api/orders
  @Post()
  create(@Body() createOrderDto: CreateOrderDto) {
    return this.ordersService.create(createOrderDto);
  }

  // GET /api/orders/:id
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.findOne(id);
  }

  // POST /api/orders/:id/lines
  @Post(':id/lines')
  addLine(
    @Param('id', ParseIntPipe) id: number,
    @Body() addLineDto: AddLineDto,
  ) {
    return this.ordersService.addLine(id, addLineDto);
  }

  // PATCH /api/orders/:id/lines/:lineId
  @Patch(':id/lines/:lineId')
  updateLine(
    @Param('id', ParseIntPipe) id: number,
    @Param('lineId', ParseIntPipe) lineId: number,
    @Body() updateLineDto: UpdateLineDto,
  ) {
    return this.ordersService.updateLine(id, lineId, updateLineDto);
  }

  // DELETE /api/orders/:id/lines/:lineId
  @Delete(':id/lines/:lineId')
  removeLine(
    @Param('id', ParseIntPipe) id: number,
    @Param('lineId', ParseIntPipe) lineId: number,
  ) {
    return this.ordersService.removeLine(id, lineId);
  }

  // POST /api/orders/:id/pay
  @Post(':id/pay')
  pay(@Param('id', ParseIntPipe) id: number, @Body() payOrderDto: PayOrderDto) {
    return this.ordersService.pay(id, payOrderDto);
  }

  // POST /api/orders/:id/cancel
  @Post(':id/cancel')
  cancel(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.cancel(id);
  }

  // POST /api/orders/:id/transfer-table
  @Post(':id/transfer-table')
  transferTable(
    @Param('id', ParseIntPipe) id: number,
    @Body() transferTableDto: TransferTableDto,
  ) {
    return this.ordersService.transferTable(id, transferTableDto);
  }
}
