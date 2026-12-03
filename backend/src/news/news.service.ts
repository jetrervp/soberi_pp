import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNewsDto } from './dto/create-news.dto';

@Injectable()
export class NewsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateNewsDto) {
    return this.prisma.news.create({ data: dto });
  }

  async findAll() {
    return this.prisma.news.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async remove(id: string) {
    return this.prisma.news.delete({ where: { id } });
  }
}
