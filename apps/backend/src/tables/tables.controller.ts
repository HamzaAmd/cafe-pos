import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { TablesService } from './tables.service';
import { OrdersService } from '../orders/orders.service';

@Controller('tables')
export class TablesController {
  constructor(
    private readonly tablesService: TablesService,
    private readonly ordersService: OrdersService,
  ) {}

  @Get()
  findAll() {
    return this.tablesService.findAll();
  }

  // GET /api/tables/:tableId/open-order
  @Get(':tableId/open-order')
  getOpenOrder(@Param('tableId', ParseIntPipe) tableId: number) {
    return this.ordersService.findOpenOrderByTable(tableId);
  }
}
