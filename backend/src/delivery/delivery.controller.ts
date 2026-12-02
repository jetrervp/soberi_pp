import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { DeliveryService } from './delivery.service';
import { JwtGuard } from '../common/guards/auth.guard';

@ApiTags('Доставка')
@ApiBearerAuth()
@Controller('delivery')
@UseGuards(JwtGuard)
export class DeliveryController {
  constructor(private readonly deliveryService: DeliveryService) {}

  @Get('options')
  @ApiOperation({ summary: 'Получить варианты доставки' })
  getOptions(
    @Query('city') city: string,
    @Query('weight') weight: number,
    @Query('totalPrice') totalPrice: number,
  ) {
    return this.deliveryService.getShippingOptions(city, weight, totalPrice);
  }
}
