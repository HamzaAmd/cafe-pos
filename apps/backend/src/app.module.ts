import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { CategoriesModule } from './categories/categories.module';
import { ProductsModule } from './products/products.module';
import { TablesModule } from './tables/tables.module';
import { OrdersModule } from './orders/orders.module';
import { PrintModule } from './print/print.module';

@Module({
  imports: [PrismaModule, CategoriesModule, ProductsModule, TablesModule, OrdersModule, PrintModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
