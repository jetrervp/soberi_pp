import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateNewsDto {
  @ApiProperty({ example: 'Обновление платформы' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'Мы добавили новые функции...' })
  @IsString()
  @IsNotEmpty()
  body: string;
}
