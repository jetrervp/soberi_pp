import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClientOrderDto } from './dto/create-client-order.dto';
import { OrderStatus } from '@prisma/client';

@Injectable()
export class ClientOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async createOrder(userId: string, dto: CreateClientOrderDto) {
    let totalPrice = 0;
    const orderItemsData: any[] = [];

    for (const item of dto.items) {
      const good = await this.prisma.good.findUnique({
        where: { id: item.goodId, storeId: dto.storeId },
        include: { sizes: true },
      });

      if (!good) throw new NotFoundException(`Товар не найден`);
      if (!good.isActive)
        throw new BadRequestException(`Товар "${good.name}" недоступен`);

      if (item.sizeId) {
        const sizeStock = good.sizes.find((s) => s.sizeId === item.sizeId);
        if (!sizeStock || sizeStock.stock < item.quantity) {
          throw new BadRequestException(
            `Недостаточно товара "${good.name}" выбранного размера`,
          );
        }
      } else if (good.stock < item.quantity) {
        throw new BadRequestException(
          `Недостаточно товара "${good.name}" на складе`,
        );
      }

      totalPrice += good.price * item.quantity;

      orderItemsData.push({
        goodId: good.id,
        sizeId: item.sizeId,
        quantity: item.quantity,
        price: good.price,
      });
    }

    let discountSum = 0;
    let couponId = null;
    if (dto.couponCode) {
      const coupon = await this.prisma.coupon.findFirst({
        where: {
          code: dto.couponCode.toUpperCase(),
          storeId: dto.storeId,
          isActive: true,
        },
      });

      if (!coupon) throw new BadRequestException('Промокод не найден');
      if (coupon.validUntil && coupon.validUntil < new Date())
        throw new BadRequestException('Промокод истек');
      if (coupon.maxUses && coupon.usedCount >= coupon.maxUses)
        throw new BadRequestException('Лимит промокода исчерпан');
      if (coupon.minOrderAmount && totalPrice < coupon.minOrderAmount) {
        throw new BadRequestException(
          `Минимальная сумма для промокода: ${coupon.minOrderAmount} руб.`,
        );
      }

      if (coupon.discountType === 'PERCENTAGE') {
        discountSum = Math.round((totalPrice * coupon.discountValue) / 100);
      } else {
        discountSum = coupon.discountValue;
      }
      if (discountSum > totalPrice) discountSum = totalPrice;
      couponId = coupon.id;
    }

    const finalPrice = totalPrice - discountSum;

    return this.prisma.$transaction(async (prisma) => {
      const order = await prisma.order.create({
        data: {
          userId,
          storeId: dto.storeId,
          totalPrice: finalPrice,
          discountSum,
          couponId,
          customerName: dto.customerName,
          phone: dto.phone,
          address: dto.address,
          comment: dto.comment,
          paymentMethod: dto.paymentMethod,
          status: OrderStatus.PENDING,
          items: { create: orderItemsData },
        },
      });

      for (const item of dto.items) {
        if (item.sizeId) {
          await prisma.goodSize.update({
            where: {
              goodId_sizeId: { goodId: item.goodId, sizeId: item.sizeId },
            },
            data: { stock: { decrement: item.quantity } },
          });
        } else {
          await prisma.good.update({
            where: { id: item.goodId },
            data: { stock: { decrement: item.quantity } },
          });
        }
      }

      if (couponId) {
        await prisma.coupon.update({
          where: { id: couponId },
          data: { usedCount: { increment: 1 } },
        });
      }

      return {
        message: 'Заказ успешно создан',
        orderId: order.id,
        totalPrice: finalPrice,
      };
    });
  }
}
