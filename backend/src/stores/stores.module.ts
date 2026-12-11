import {
  StoreEditorController,
  PublicStoreController,
} from './store-editor.controller';
import { StoreEditorService } from './store-editor.service';
import { Module } from '@nestjs/common';
import { StoresService } from './stores.service';
import { StoresController } from './stores.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { MinioModule } from '../common/minio/minio.module';

@Module({
  imports: [PrismaModule, MinioModule],
  controllers: [PublicStoreController, StoreEditorController, StoresController],
  providers: [StoresService, StoreEditorService],
})
export class StoresModule {}
