import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { CheckoutDto } from './checkout.dto';
import { StorefrontOrdersService } from './storefront-orders.service';

@Controller()
export class StorefrontOrdersController {
  constructor(private readonly orders: StorefrontOrdersService) {}

  @Post('stores/public/:slug/orders')
  create(@Param('slug') slug: string, @Body() dto: CheckoutDto) {
    return this.orders.create(slug, dto);
  }

  @Get('stores/public/:slug/orders/receipt/:key')
  receipt(
    @Param('slug') slug: string,
    @Param('key', ParseUUIDPipe) key: string,
  ) {
    return this.orders.receipt(slug, key);
  }

  @Get('orders/track/:token')
  track(@Param('token', ParseUUIDPipe) token: string) {
    return this.orders.track(token);
  }
}
