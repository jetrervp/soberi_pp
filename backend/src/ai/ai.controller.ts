import {
  Body,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { AiService } from './ai.service';
import { JwtGuard } from '../common/guards/auth.guard';

@ApiTags('ИИ-помощник')
@ApiBearerAuth()
@Controller('ai')
@UseGuards(JwtGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('generate-description')
  @UseInterceptors(FileInterceptor('image'))
  @ApiOperation({ summary: 'Сгенерировать описание по картинке и названию' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Кроссовки Nike' },
        image: { type: 'string', format: 'binary' },
      },
    },
  })
  async generate(
    @Body('name') name: string,
    @UploadedFile() image: Express.Multer.File,
  ) {
    if (!image) {
      throw new Error('Картинка не загружена');
    }

    const description = await this.aiService.generateDescription(image, name);
    return { description };
  }
}
