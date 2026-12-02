import { Injectable } from '@nestjs/common';
import { YookassaService, CurrencyEnum } from '@companix/yookassa';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly yookassa: YookassaService,
    private readonly prisma: PrismaService,
  ) {}

  async createPayment(orderId: string, amount: number, returnUrl: string) {
    const payment = await this.yookassa.payments.create({
      amount: {
        value: amount.toFixed(2),
        currency: CurrencyEnum.RUB,
      },
      capture: true,
      description: `Оплата заказа №${orderId}`,
      confirmation: {
        type: 'redirect',
        return_url: returnUrl,
      },
      metadata: {
        orderId: orderId,
      },
    });

    await this.prisma.order.update({
      where: { id: orderId },
      data: { paymentId: payment.id },
    });

    return {
      paymentId: payment.id,
      confirmationUrl: (payment.confirmation as any)?.confirmation_url,
    };
  }
}
