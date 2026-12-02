import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { JwtGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Оплата')
@ApiBearerAuth()
@Controller('payments')
@UseGuards(JwtGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('create')
  @ApiOperation({ summary: 'Создать платеж для заказа' })
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: { orderId: string; returnUrl: string },
  ) {
    return this.paymentsService.createPayment(dto.orderId, 1000, dto.returnUrl);
  }
}
