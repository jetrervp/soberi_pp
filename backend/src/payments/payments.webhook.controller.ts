import { Body, Controller, Post } from '@nestjs/common';
import * as yookassa from '@companix/yookassa';
import { PrismaService } from '../prisma/prisma.service';

@Controller('webhooks')
export class PaymentsWebhookController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('yookassa')
  @yookassa.YookassaWebhook()
  async handleYookassaWebhook(@Body() payload: yookassa.WebhookNotification) {
    if (payload.event === 'payment.succeeded') {
      const payment = payload.object;
      const orderId = payment.metadata?.orderId as string | undefined;

      if (orderId) {
        await this.prisma.order.update({
          where: { id: orderId },
          data: {
            status: 'PROCESSING',
            paymentStatus: 'SUCCEEDED',
          },
        });
      }
    }
    return { success: true };
  }
}
