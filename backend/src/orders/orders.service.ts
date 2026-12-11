import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async getStoreOrders(userId: string, storeId: string) {
    const member = await this.prisma.storeMember.findUnique({
      where: { userId_storeId: { userId, storeId } },
    });

    if (!member) {
      throw new ForbiddenException(
        'У вас нет доступа к заказам этого магазина',
      );
    }

    const orders = await this.prisma.order.findMany({
      where: { storeId },
      include: {
        items: {
          include: {
            good: { select: { name: true, price: true } },
            size: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map((order) => ({
      ...order,
      totalPrice: order.totalPrice.toNumber(),
      items: order.items.map((item) => ({
        ...item,
        price: item.price.toNumber(),
        good: { ...item.good, price: item.good.price.toNumber() },
      })),
    }));
  }

  async updateOrderStatus(
    userId: string,
    orderId: string,
    dto: UpdateOrderStatusDto,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException('Заказ не найден');
    }

    const member = await this.prisma.storeMember.findUnique({
      where: { userId_storeId: { userId, storeId: order.storeId } },
    });

    if (!member) {
      throw new ForbiddenException('У вас нет прав на изменение этого заказа');
    }

    if (order.status === dto.status)
      return { ...order, totalPrice: order.totalPrice.toNumber() };
    const history = Array.isArray(order.history)
      ? order.history
      : [{ status: order.status, createdAt: order.updatedAt.toISOString() }];
    const changed = await this.prisma.order.updateMany({
      where: { id: orderId, status: order.status },
      data: {
        status: dto.status,
        history: [
          ...history,
          { status: dto.status, createdAt: new Date().toISOString() },
        ],
      },
    });
    if (!changed.count) throw new ConflictException('Статус заказа изменился');
    const updated = await this.prisma.order.findUniqueOrThrow({
      where: { id: orderId },
    });
    return { ...updated, totalPrice: updated.totalPrice.toNumber() };
  }
}
