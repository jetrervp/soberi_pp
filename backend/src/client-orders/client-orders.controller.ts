import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { ClientOrdersService } from './client-orders.service';
import { CreateClientOrderDto } from './dto/create-client-order.dto';
import { JwtGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Заказы (клиент)')
@ApiBearerAuth()
@Controller('client-orders')
@UseGuards(JwtGuard)
export class ClientOrdersController {
  constructor(private readonly clientOrdersService: ClientOrdersService) {}

  @Post()
  @ApiOperation({
    summary: 'Оформить заказ',
    description: 'Создает новый заказ от лица покупателя.',
  })
  @ApiResponse({ status: 201, description: 'Заказ создан' })
  @ApiResponse({
    status: 400,
    description: 'Ошибка валидации или недостаточно товара',
  })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateClientOrderDto) {
    return this.clientOrdersService.createOrder(userId, dto);
  }
}
