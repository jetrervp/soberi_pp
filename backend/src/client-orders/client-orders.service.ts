import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClientOrderDto } from './dto/create-client-order.dto';
import { OrderStatus, Prisma } from '@prisma/client';

@Injectable()
export class ClientOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async createOrder(userId: string, dto: CreateClientOrderDto) {
    return this.prisma.$transaction(async (prisma) => {
      const store = await prisma.store.updateMany({
        where: { id: dto.storeId, status: 'ACTIVE' },
        data: { revision: { increment: 1 } },
      });
      if (!store.count) throw new NotFoundException('Магазин недоступен');
      let totalPrice = 0;
      const orderItemsData: Prisma.OrderItemUncheckedCreateWithoutOrderInput[] =
        [];

      for (const item of dto.items) {
        const good = await prisma.good.findUnique({
          where: { id: item.goodId, storeId: dto.storeId },
          include: { sizes: true },
        });

        if (!good) throw new NotFoundException(`Товар не найден`);
        if (!good.isActive || good.archived)
          throw new BadRequestException(`Товар "${good.name}" недоступен`);

        const data = { stock: { decrement: item.quantity } };
        const stock = { gte: item.quantity };
        if (good.sizes.length && !item.sizeId)
          throw new BadRequestException('Выберите размер');
        if (good.pooledSizes.length || (item.sizeId && !good.sizes.length)) {
          const size =
            item.sizeId &&
            (await prisma.size.findUnique({ where: { id: item.sizeId } }));
          if (!size || !good.pooledSizes.includes(size.name))
            throw new BadRequestException('Размер недоступен');
        }
        const reserved = good.sizes.length
          ? await prisma.goodSize.updateMany({
              where: { goodId: good.id, sizeId: item.sizeId, stock },
              data,
            })
          : await prisma.good.updateMany({
              where: { id: good.id, stock },
              data,
            });
        if (!reserved.count)
          throw new BadRequestException(`Недостаточно товара "${good.name}"`);

        totalPrice += Number(good.price) * item.quantity;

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
        const coupon = await prisma.coupon.findFirst({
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

      const order = await prisma.order.create({
        data: {
          userId,
          storeId: dto.storeId,
          totalPrice: finalPrice,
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
