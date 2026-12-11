import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtGuard } from '../common/guards/auth.guard';
import { StoreEditorService } from './store-editor.service';
import { DraftDto, EditorDto, RevisionDto, TemplateDto } from './editor.dto';

@Controller('store-editor')
@UseGuards(JwtGuard)
export class StoreEditorController {
  constructor(private readonly editor: StoreEditorService) {}

  @Post()
  create(@CurrentUser('id') user: string, @Body() dto: DraftDto) {
    return this.editor.create(user, dto);
  }

  @Get()
  templates(@CurrentUser('id') user: string) {
    return this.editor.templates(user);
  }

  @Get(':id')
  get(@CurrentUser('id') user: string, @Param('id') id: string) {
    return this.editor.get(user, id);
  }

  @Get(':id/revision')
  revision(@CurrentUser('id') user: string, @Param('id') id: string) {
    return this.editor.revision(user, id);
  }

  @Put(':id')
  save(
    @CurrentUser('id') user: string,
    @Param('id') id: string,
    @Body() dto: EditorDto,
  ) {
    return this.editor.save(user, id, dto);
  }

  @Post(':id/template')
  apply(
    @CurrentUser('id') user: string,
    @Param('id') id: string,
    @Body() dto: TemplateDto,
  ) {
    return this.editor.apply(user, id, dto);
  }

  @Post(':id/complete')
  complete(
    @CurrentUser('id') user: string,
    @Param('id') id: string,
    @Body() dto: RevisionDto,
  ) {
    return this.editor.publish(user, id, dto.revision, true);
  }

  @Post(':id/publish')
  publish(
    @CurrentUser('id') user: string,
    @Param('id') id: string,
    @Body() dto: RevisionDto,
  ) {
    return this.editor.publish(user, id, dto.revision, false);
  }

  @Post(':id/photo')
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: 8 * 1024 * 1024 } }),
  )
  upload(
    @CurrentUser('id') user: string,
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.editor.upload(user, id, file);
  }
}

@Controller('stores/public')
export class PublicStoreController {
  constructor(private readonly editor: StoreEditorService) {}
  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.editor.publicStore(slug);
  }
}
