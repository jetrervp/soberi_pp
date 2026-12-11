import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import slugify from 'slugify';
import { PrismaService } from '../prisma/prisma.service';
import { MinioService } from '../common/minio/minio.service';
import { DraftDto, EditorDto, TemplateDto } from './editor.dto';
import { layout } from './store-layout';

const goodInclude = { sizes: { include: { size: true } } } as const;
type Good = Prisma.GoodGetPayload<{ include: typeof goodInclude }>;

function product(good: Good) {
  return {
    key: good.id,
    name: good.name,
    description: good.description ?? '',
    categoryId: good.categoryId,
    price: good.price.times(100).toNumber(),
    photoId: good.images[0] ?? null,
    photo: good.images[0] ?? null,
    stock: good.sizes.length
      ? good.sizes.reduce((total, row) => total + row.stock, 0)
      : good.stock,
    sizes: good.sizes.length
      ? good.sizes.map((row) => row.size.name)
      : good.pooledSizes,
  };
}

@Injectable()
export class StoreEditorService {
  constructor(
    private readonly db: PrismaService,
    private readonly media: MinioService,
  ) {}

  async create(userId: string, dto: DraftDto) {
    // The browser keeps this UUID until it receives the draft.
    const name = dto.name.trim();
    const prefix =
      slugify(name, { lower: true, strict: true }).slice(0, 80) || 'shop';
    try {
      await this.db.store.create({
        data: {
          id: dto.key,
          slug: prefix + '-' + dto.key,
          name,
          description: dto.description.trim(),
          setupStep: 1,
          payment: 'link',
          members: { create: { userId, role: 'OWNER' } },
        },
      });
    } catch (error) {
      if (!(
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ))
        throw error;
    }
    return this.get(userId, dto.key);
  }

  templates(userId: string) {
    return this.db.store.findMany({
      where: {
        members: { some: { userId } },
        draftBlocks: { not: Prisma.DbNull },
      },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  async revision(userId: string, id: string) {
    const row = await this.db.store.findFirst({
      where: { id, members: { some: { userId } } },
      select: { revision: true },
    });
    if (!row) throw new NotFoundException('Магазин не найден');
    return row;
  }

  async get(userId: string, id: string) {
    const store = await this.db.store.findFirst({
      where: { id, members: { some: { userId } } },
      include: {
        goods: {
          where: { archived: false },
          include: goodInclude,
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!store) throw new NotFoundException('Магазин не найден');
    const categories = await this.db.goodCategory.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    return {
      id,
      slug: store.slug,
      name: store.name,
      description: store.description ?? '',
      logo: store.logoUrl,
      logoPhotoId: store.logoUrl,
      status: store.status,
      revision: store.revision,
      setupStep: store.setupStep,
      products: store.goods.map(product),
      categories,
      blocks: store.draftBlocks,
      origin: store.origin,
      destinationCities: store.destinationCities,
      payment: store.payment,
      paymentUrl: store.paymentUrl,
    };
  }

  async publicStore(slug: string) {
    const store = await this.db.store.findFirst({
      where: { status: 'ACTIVE', OR: [{ slug }, { id: slug }] },
      include: {
        goods: {
          where: { archived: false, isActive: true },
          include: goodInclude,
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!store) throw new NotFoundException('Магазин не найден');
    return {
      slug: store.slug,
      name: store.name,
      description: store.description ?? '',
      logo: store.logoUrl,
      products: store.goods.map(product),
      blocks: store.liveBlocks,
      destinationCities: store.destinationCities,
      payment: store.payment,
      paymentAvailable: store.payment === 'arrival' || !!store.paymentUrl,
    };
  }

  private async lock(
    tx: Prisma.TransactionClient,
    userId: string,
    id: string,
    revision: number,
    ownerOnly = true,
  ) {
    const member = await tx.storeMember.findUnique({
      where: { userId_storeId: { userId, storeId: id } },
    });
    if (!member || (ownerOnly && member.role !== 'OWNER'))
      throw new ForbiddenException('Недостаточно прав на изменение магазина');
    const changed = await tx.store.updateMany({
      where: { id, revision, status: { in: ['DRAFT', 'ACTIVE'] } },
      data: { revision: { increment: 1 } },
    });
    if (!changed.count)
      throw new ConflictException(
        'Магазин изменился или недоступен для редактирования. Обновите страницу.',
      );
  }

  async save(userId: string, id: string, dto: EditorDto) {
    return this.db.$transaction(
      async (tx) => {
        const inventoryOnly =
          dto.products !== undefined &&
          Object.keys(dto).every(
            (key) =>
              ['products', 'revision'].includes(key) ||
              dto[key as keyof EditorDto] === undefined,
          );
        await this.lock(tx, userId, id, dto.revision, !inventoryOnly);
        if (dto.products) await this.saveGoods(tx, id, dto.products);
        return tx.store.update({
          where: { id },
          data: {
            name: dto.name?.trim(),
            description: dto.description?.trim(),
            logoUrl: dto.logoPhotoId,
            setupStep: dto.step,
            origin: dto.origin,
            destinationCities: dto.destinationCities,
            payment: dto.payment,
            paymentUrl: dto.paymentUrl,
            draftBlocks:
              dto.blocks === undefined ? undefined : layout(dto.blocks),
          },
          select: { revision: true, name: true, description: true },
        });
      },
      { timeout: 20000 },
    );
  }

  private async saveGoods(
    tx: Prisma.TransactionClient,
    storeId: string,
    products: NonNullable<EditorDto['products']>,
  ) {
    const existing = await tx.good.findMany({
      where: { storeId, archived: false },
      include: goodInclude,
    });
    const byId = new Map(existing.map((row) => [row.id, row]));
    const retained = new Set(products.map((row) => row.key));
    await tx.good.updateMany({
      where: {
        storeId,
        id: {
          in: existing
            .filter((row) => !retained.has(row.id))
            .map((row) => row.id),
        },
      },
      data: { archived: true },
    });
    for (const row of products) {
      const old = byId.get(row.key);
      const data = {
        name: row.name.trim(),
        description: row.description,
        categoryId: row.categoryId ?? null,
        price: new Prisma.Decimal(row.price).div(100),
        images:
          old && old.images[0] === row.photoId
            ? old.images
            : row.photoId
              ? [row.photoId]
              : [],
      };
      if (
        row.categoryId &&
        !(await tx.goodCategory.findUnique({
          where: { id: row.categoryId },
          select: { id: true },
        }))
      )
        throw new BadRequestException('Категория не найдена');
      if (!old) {
        try {
          await tx.good.create({
            data: {
              ...data,
              id: row.key,
              storeId,
              stock: row.stock,
              pooledSizes: row.sizes,
            },
          });
        } catch (error) {
          if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2002'
          )
            throw new ConflictException(
              'Идентификатор товара уже используется',
            );
          throw error;
        }
      } else if (old.sizes.length) {
        const previous = product(old);
        if (
          previous.stock !== row.stock ||
          previous.sizes.length !== row.sizes.length ||
          previous.sizes.some((size) => !row.sizes.includes(size))
        )
          throw new BadRequestException(
            'Для этого товара остатки учитываются отдельно по каждому размеру',
          );
        await tx.good.update({ where: { id: old.id }, data });
      } else {
        await tx.good.update({
          where: { id: old.id },
          data: { ...data, stock: row.stock, pooledSizes: row.sizes },
        });
      }
    }
  }

  async apply(userId: string, id: string, dto: TemplateDto) {
    return this.db.$transaction(async (tx) => {
      await this.lock(tx, userId, id, dto.revision);
      const source = await tx.store.findFirst({
        where: { id: dto.sourceId, members: { some: { userId } } },
        select: { draftBlocks: true },
      });
      if (!Array.isArray(source?.draftBlocks))
        throw new NotFoundException('Шаблон не найден');
      const blocks = layout(
        source.draftBlocks.map((block) => ({
          ...(block as Prisma.JsonObject),
          productKeys: [],
          categoryId: null,
        })),
      );
      const store = await tx.store.update({
        where: { id },
        data: { draftBlocks: blocks },
      });
      return { blocks: store.draftBlocks, revision: store.revision };
    });
  }

  async publish(
    userId: string,
    id: string,
    revision: number,
    complete: boolean,
  ) {
    return this.db.$transaction(async (tx) => {
      await this.lock(tx, userId, id, revision);
      const store = await tx.store.findUniqueOrThrow({ where: { id } });
      if (complete ? store.status !== 'DRAFT' : store.status !== 'ACTIVE')
        throw new ConflictException('Статус магазина изменился');
      if (
        complete &&
        (store.setupStep !== 4 ||
          !store.origin.trim() ||
          !store.destinationCities.some((city) => city.trim()) ||
          (store.payment === 'link' && !store.paymentUrl))
      )
        throw new BadRequestException('Завершите настройку доставки и оплаты');
      return tx.store.update({
        where: { id },
        data: {
          liveBlocks: store.draftBlocks ?? Prisma.DbNull,
          ...(complete && { status: 'PENDING_REVIEW', setupStep: 5 }),
        },
        select: { status: true, revision: true },
      });
    });
  }

  async upload(userId: string, id: string, file: Express.Multer.File) {
    await this.revision(userId, id);
    if (
      !file ||
      !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(
        file.mimetype,
      )
    )
      throw new BadRequestException('Выберите PNG, JPEG, WebP или GIF');
    const photo = await this.media.uploadFile(file, 'stores/' + id);
    return { photoId: photo, photo };
  }
}
