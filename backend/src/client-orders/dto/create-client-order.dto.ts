import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod } from '@prisma/client';

class ClientOrderItemDto {
  @ApiProperty({ description: 'ID товара' })
  @IsString()
  goodId: string;

  @ApiPropertyOptional({ description: 'ID размера (если есть)' })
  @IsOptional()
  @IsString()
  sizeId?: string;

  @ApiProperty({ description: 'Количество', example: 2 })
  @IsInt()
  @Min(1)
  quantity: number;
}

export class CreateClientOrderDto {
  @ApiProperty({ description: 'ID магазина, в котором оформляется заказ' })
  @IsString()
  @IsNotEmpty()
  storeId: string;

  @ApiProperty({ type: [ClientOrderItemDto], description: 'Список товаров' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClientOrderItemDto)
  items: ClientOrderItemDto[];

  @ApiProperty({ example: 'Иванов Иван' })
  @IsString()
  @IsNotEmpty()
  customerName: string;

  @ApiProperty({ example: '+79991234567' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiPropertyOptional({ example: 'г. Москва, ул. Ленина, д. 1' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: 'Позвоните за час' })
  @IsOptional()
  @IsString()
  comment?: string;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.CASH_ON_DELIVERY })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @ApiPropertyOptional({ example: 'SALE2026', description: 'Промокод' })
  @IsOptional()
  @IsString()
  couponCode?: string;
}
