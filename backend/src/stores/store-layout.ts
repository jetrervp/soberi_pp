import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

const kinds = ['hero', 'catalog', 'text', 'image', 'contacts'];
const textFields = [
  'title',
  'text',
  'color',
  'font',
  'imageMode',
  'bgMode',
  'bgEnd',
  'phone',
  'telegram',
  'vk',
  'whatsapp',
  'max',
  'categoryId',
];

export function layout(input: unknown[] | null) {
  if (!input) return Prisma.DbNull;
  return input.map((value): Prisma.InputJsonObject => {
    const invalid = () => new BadRequestException('Некорректный блок витрины');
    if (!value || typeof value !== 'object') throw invalid();
    const block = value as Record<string, unknown>;
    if (
      typeof block.id !== 'string' ||
      typeof block.kind !== 'string' ||
      !kinds.includes(block.kind) ||
      !Array.isArray(block.productKeys) ||
      !block.productKeys.every((key) => typeof key === 'string')
    )
      throw invalid();
    const out: Record<string, Prisma.InputJsonValue> = {
      id: block.id,
      kind: block.kind,
      productKeys: block.productKeys,
      title: '',
      text: '',
      color: '#ffffff',
    };
    for (const key of textFields) {
      if (block[key] == null) continue;
      if (typeof block[key] !== 'string' || block[key].length > 2000)
        throw invalid();
      out[key] = block[key];
    }
    for (const key of ['span', 'shade', 'bgAngle']) {
      if (typeof block[key] === 'number' && Number.isFinite(block[key]))
        out[key] = block[key];
    }
    if (typeof block.photoCover === 'boolean')
      out.photoCover = block.photoCover;
    for (const [id, url] of [
      ['photoId', 'photo'],
      ['bgPhotoId', 'bgPhoto'],
    ]) {
      const photo = block[id];
      if (photo == null) continue;
      if (typeof photo !== 'string' || !/^https?:\/\//i.test(photo))
        throw invalid();
      out[id] = out[url] = photo;
    }
    return out;
  });
}
