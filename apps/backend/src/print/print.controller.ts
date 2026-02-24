import { Controller, Post, Param, ParseIntPipe } from '@nestjs/common';
import { PrintService } from './print.service';

@Controller('print')
export class PrintController {
  constructor(private readonly printService: PrintService) {}

  // POST /api/print/test
  @Post('test')
  printTest() {
    return this.printService.printTest();
  }

  // POST /api/print/ticket/:orderId
  @Post('ticket/:orderId')
  printTicket(@Param('orderId', ParseIntPipe) orderId: number) {
    return this.printService.printTicket(orderId);
  }
}
