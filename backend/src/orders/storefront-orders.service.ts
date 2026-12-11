import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Order, OrderStatus, Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CheckoutDto } from './checkout.dto';

const paymentType = (order: Order) =>
  order.paymentMethod === 'CASH_ON_DELIVERY' ? 'arrival' : 'link';
const history = (order: Order) =>
  Array.isArray(order.history)
    ? order.history
    : [{ status: order.status, createdAt: order.updatedAt.toISOString() }];
function receipt(order: Order) {
  return {
    id: order.id,
    total: order.totalPrice.times(100).toNumber(),
    payment: paymentType(order),
    paymentUrl: order.paymentLink,
    trackingToken: order.trackingToken,
  };
}
function summary(order: Order & { store: { name: string } }) {
  const [firstName, ...last] = order.customerName.split(' ');
  return {
    id: order.id,
    storeName: order.store.name,
    firstName,
    lastName: last.join(' '),
    total: order.totalPrice.times(100).toNumber(),
    status: order.status,
    createdAt: order.createdAt,
  };
}

@Injectable()
export class StorefrontOrdersService {
  constructor(private readonly db: PrismaService) {}

  async create(slug: string, dto: CheckoutDto) {
    return this.db.$transaction(
      async (tx) => {
        // Serialize checkout with inventory edits and with a retry of the same request.
        const active = await tx.$queryRaw<
          { id: string }[]
        >`SELECT id FROM "Store" WHERE slug = ${slug} AND status = 'ACTIVE' FOR UPDATE`;
        if (!active.length) throw new NotFoundException('Магазин не найден');
        const store = await tx.store.findUniqueOrThrow({ where: { slug } });
        const existing = await tx.order.findUnique({
          where: { requestKey: dto.requestKey },
        });
        if (existing) {
          if (existing.storeId !== store.id)
            throw new ConflictException('Ключ заказа уже использован');
          return receipt(existing);
        }
        if (
          store.destinationCities.length &&
          !store.destinationCities.includes(dto.city)
        )
          throw new BadRequestException('Город доставки недоступен');
        if (store.payment === 'link' && !store.paymentUrl)
          throw new BadRequestException('Магазин ещё не настроил оплату');
        let cents = 0;
        const lines: Prisma.OrderItemUncheckedCreateWithoutOrderInput[] = [];
        for (const item of dto.items) {
          const good = await tx.good.findFirst({
            where: {
              id: item.productKey,
              storeId: store.id,
              archived: false,
              isActive: true,
            },
            include: { sizes: { include: { size: true } } },
          });
          if (!good) throw new ConflictException('Товар больше не доступен');
          const variant = good.sizes.find((row) => row.size.name === item.size);
          let sizeId = variant?.sizeId;
          if (good.sizes.length && !variant)
            throw new ConflictException('Выбранный размер недоступен');
          if (good.pooledSizes.length) {
            if (!item.size || !good.pooledSizes.includes(item.size))
              throw new ConflictException('Выберите доступный размер');
            sizeId = (
              await tx.size.upsert({
                where: { name: item.size },
                create: { name: item.size },
                update: {},
              })
            ).id;
          } else if (item.size && !variant)
            throw new ConflictException('Выбранный размер недоступен');
          const stock = { gte: item.quantity };
          const data = { stock: { decrement: item.quantity } };
          const reserved = variant
            ? await tx.goodSize.updateMany({
                where: { goodId: good.id, sizeId, stock },
                data,
              })
            : await tx.good.updateMany({ where: { id: good.id, stock }, data });
          if (!reserved.count)
            throw new ConflictException(
              'Остаток товара изменился. Проверьте корзину.',
            );
          cents += good.price.times(100).times(item.quantity).toNumber();
          lines.push({
            goodId: good.id,
            sizeId,
            quantity: item.quantity,
            price: good.price,
          });
        }
        if (cents !== dto.expectedTotal)
          throw new ConflictException(
            'Стоимость заказа изменилась. Проверьте корзину.',
          );
        const order = await tx.order.create({
          data: {
            storeId: store.id,
            requestKey: dto.requestKey,
            trackingToken: randomUUID(),
            paymentMethod:
              store.payment === 'link' ? 'CARD_ONLINE' : 'CASH_ON_DELIVERY',
            paymentLink: store.payment === 'link' ? store.paymentUrl : null,
            totalPrice: new Prisma.Decimal(cents).div(100),
            customerName: dto.firstName.trim() + ' ' + dto.lastName.trim(),
            buyerEmail: dto.email,
            phone: dto.phone,
            city: dto.city,
            street: dto.street,
            house: dto.house,
            address: [dto.city, dto.street, dto.house].join(', '),
            history: [
              { status: 'PENDING', createdAt: new Date().toISOString() },
            ],
            items: { create: lines },
          },
        });
        await tx.store.update({
          where: { id: store.id },
          data: { revision: { increment: 1 } },
        });
        return receipt(order);
      },
      { timeout: 20000 },
    );
  }

  async receipt(slug: string, requestKey: string) {
    const order = await this.db.order.findFirst({
      where: { requestKey, store: { slug } },
    });
    if (!order) throw new NotFoundException('Заказ не найден');
    return receipt(order);
  }

  async track(trackingToken: string) {
    const order = await this.db.order.findUnique({
      where: { trackingToken },
      include: { store: { select: { name: true, slug: true } } },
    });
    if (!order) throw new NotFoundException('Заказ не найден');
    return {
      id: order.id,
      storeName: order.store.name,
      storeSlug: order.store.slug,
      status: order.status,
      history: history(order),
    };
  }

  async list(userId: string, completed: boolean, before?: string) {
    const terminal: OrderStatus[] = ['DELIVERED', 'CANCELLED'];
    const rows = await this.db.order.findMany({
      where: {
        store: { members: { some: { userId } } },
        status: completed ? { in: terminal } : { notIn: terminal },
      },
      include: { store: { select: { name: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 31,
      ...(before && { cursor: { id: before }, skip: 1 }),
    });
    return {
      orders: rows.slice(0, 30).map(summary),
      next: rows.length > 30 ? rows[29].id : undefined,
    };
  }

  async detail(userId: string, id: string) {
    const order = await this.db.order.findFirst({
      where: { id, store: { members: { some: { userId } } } },
      include: {
        store: { select: { name: true } },
        items: {
          include: {
            good: { select: { name: true } },
            size: { select: { name: true } },
          },
        },
      },
    });
    if (!order) throw new NotFoundException('Заказ не найден');
    return {
      ...summary(order),
      email: order.buyerEmail ?? '',
      phone: order.phone,
      city: order.city ?? '',
      street: order.street ?? order.address ?? '',
      house: order.house ?? '',
      payment: paymentType(order),
      history: history(order),
      items: order.items.map((row) => ({
        id: row.id,
        name: row.good.name,
        size: row.size?.name ?? null,
        unitPrice: row.price.times(100).toNumber(),
        quantity: row.quantity,
      })),
    };
  }
}
