import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class DraftDto {
  @IsUUID() key: string;
  @IsString() @Matches(/\S/) @MaxLength(100) name: string;
  @IsString() @MaxLength(2000) description: string;
}

export class RevisionDto {
  @IsInt() @Min(0) revision: number;
}

export class TemplateDto extends RevisionDto {
  @IsString() @IsNotEmpty() @MaxLength(100) sourceId: string;
}

class ProductDto {
  @IsString() @IsNotEmpty() @MaxLength(100) key: string;
  @IsString() @Matches(/\S/) @MaxLength(100) name: string;
  @IsString() @MaxLength(1000) description: string;
  @IsInt() @Min(0) @Max(2147483647) price: number;
  @IsInt() @Min(0) @Max(2147483647) stock: number;
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  sizes: string[];
  @IsOptional() @IsString() @MaxLength(100) categoryId?: string | null;
  @IsOptional()
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
    require_tld: false,
  })
  photoId?: string | null;
}

export class EditorDto extends RevisionDto {
  @ValidateIf((_, v) => v !== undefined)
  @IsString()
  @Matches(/\S/)
  @MaxLength(100)
  name?: string;
  @ValidateIf((_, v) => v !== undefined)
  @IsString()
  @MaxLength(2000)
  description?: string;
  @IsOptional()
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
    require_tld: false,
  })
  logoPhotoId?: string | null;
  @ValidateIf((_, v) => v !== undefined) @IsInt() @Min(0) @Max(4) step?: number;
  @ValidateIf((_, v) => v !== undefined)
  @IsString()
  @MaxLength(100)
  origin?: string;
  @ValidateIf((_, v) => v !== undefined)
  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  destinationCities?: string[];
  @ValidateIf((_, v) => v !== undefined)
  @IsIn(['arrival', 'link'])
  payment?: string;
  @ValidateIf((_, v) => v !== undefined && v !== '')
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2000)
  paymentUrl?: string;
  @ValidateIf((_, v) => v !== undefined)
  @IsArray()
  @ArrayUnique((p: ProductDto) => p?.key)
  @ArrayMaxSize(250)
  @ValidateNested({ each: true })
  @Type(() => ProductDto)
  products?: ProductDto[];
  @IsOptional() @IsArray() @ArrayMaxSize(100) blocks?: unknown[] | null;
}
