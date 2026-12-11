import { StorefrontOrdersService } from './storefront-orders.service';
import { StorefrontOrdersController } from './storefront-orders.controller';
import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';

@Module({
  controllers: [StorefrontOrdersController, OrdersController],
  providers: [OrdersService, StorefrontOrdersService],
})
export class OrdersModule {}
