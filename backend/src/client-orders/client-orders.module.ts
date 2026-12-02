import { Module } from '@nestjs/common';
import { ClientOrdersService } from './client-orders.service';
import { ClientOrdersController } from './client-orders.controller';

@Module({
  controllers: [ClientOrdersController],
  providers: [ClientOrdersService],
})
export class ClientOrdersModule {}
