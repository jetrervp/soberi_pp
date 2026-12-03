import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StoreStatus, PlatformRole } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getAllStores(status?: StoreStatus) {
    return this.prisma.store.findMany({
      where: status ? { status } : {},
      include: {
        members: { include: { user: { select: { email: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateStoreStatus(storeId: string, status: StoreStatus) {
    const store = await this.prisma.store.findUnique({
      where: { id: storeId },
    });
    if (!store) throw new NotFoundException('Магазин не найден');

    return this.prisma.store.update({
      where: { id: storeId },
      data: { status },
    });
  }

  async getAllUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isBlocked: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async toggleUserBlock(userId: string, isBlocked: boolean) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { isBlocked },
    });
  }

  async changeUserRole(userId: string, role: PlatformRole) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Пользователь не найден');
    return this.prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, email: true, role: true },
    });
  }

  async getAllGoods() {
    return this.prisma.good.findMany({
      include: { store: { select: { name: true } }, category: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async toggleGoodActive(goodId: string, isActive: boolean) {
    return this.prisma.good.update({
      where: { id: goodId },
      data: { isActive },
    });
  }

  async getFinancialStats() {
    const totalRevenue = await this.prisma.order.aggregate({
      where: { status: 'DELIVERED' },
      _sum: { totalPrice: true },
      _count: { id: true },
    });

    const orders = await this.prisma.order.findMany({
      include: {
        store: { select: { name: true } },
        user: { select: { email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return {
      totalRevenue: totalRevenue._sum.totalPrice || 0,
      totalOrders: totalRevenue._count.id,
      recentOrders: orders,
    };
  }
}
