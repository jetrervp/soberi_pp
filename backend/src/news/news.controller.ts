import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { NewsService } from './news.service';
import { CreateNewsDto } from './dto/create-news.dto';
import { JwtGuard } from '../common/guards/auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { PlatformRole } from '@prisma/client';

@ApiTags('Новости')
@Controller('news')
export class NewsController {
  constructor(private readonly newsService: NewsService) {}

  @Get()
  @ApiOperation({ summary: 'Получить все новости (доступно всем)' })
  findAll() {
    return this.newsService.findAll();
  }

  @Post()
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(PlatformRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Создать новость (только для админа)' })
  create(@Body() dto: CreateNewsDto) {
    return this.newsService.create(dto);
  }

  @Delete(':id')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(PlatformRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Удалить новость (только для админа)' })
  remove(@Param('id') id: string) {
    return this.newsService.remove(id);
  }
}
