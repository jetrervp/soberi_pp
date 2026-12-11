import { AiModule } from '../ai/ai.module';
import { Module } from '@nestjs/common';
import { GoodsService } from './goods.service';
import { GoodsController } from './goods.controller';

@Module({
  imports: [AiModule],
  controllers: [GoodsController],
  providers: [GoodsService],
})
export class GoodsModule {}
