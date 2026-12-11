import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class CartLine {
  @IsString() @Matches(/\S/) @MaxLength(100) productKey: string;
  @IsOptional() @IsString() @MaxLength(40) size?: string;
  @IsInt() @Min(1) @Max(20) quantity: number;
}

export class CheckoutDto {
  @IsUUID('4') requestKey: string;
  @IsInt() @Min(0) expectedTotal: number;
  @IsString() @Matches(/\S/) @MaxLength(80) firstName: string;
  @IsString() @Matches(/\S/) @MaxLength(80) lastName: string;
  @IsEmail() @MaxLength(200) email: string;
  @IsString() @Matches(/\S/) @MaxLength(32) phone: string;
  @IsString() @Matches(/\S/) @MaxLength(100) city: string;
  @IsString() @Matches(/\S/) @MaxLength(150) street: string;
  @IsString() @Matches(/\S/) @MaxLength(35) house: string;
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(250)
  @ValidateNested({ each: true })
  @Type(() => CartLine)
  items: CartLine[];
}
