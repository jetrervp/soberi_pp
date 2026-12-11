import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

@Injectable()
export class AiService {
  private openai?: OpenAI;

  constructor(private readonly configService: ConfigService) {
    if (this.configService.get<string>('OPENROUTER_API_KEY'))
      this.openai = new OpenAI({
        apiKey: this.configService.getOrThrow<string>('OPENROUTER_API_KEY'),
        baseURL: 'https://openrouter.ai/api/v1',
      });
  }

  async generateDescription(
    image: Express.Multer.File,
    productName: string,
  ): Promise<string> {
    try {
      if (!this.openai) throw new Error('Для ИИ требуется OPENROUTER_API_KEY');
      const base64Image = image.buffer.toString('base64');
      const imageUrl = `data:${image.mimetype};base64,${base64Image}`;

      const response = await this.openai.chat.completions.create({
        model: 'google/gemma-4-26b-a4b-it:free',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Ты профессиональный копирайтер. Напиши продающее описание для товара "${productName}". Опиши его преимущества и особенности. Так же напиши теги, которые могут помочь в поиске этого товара.`,
              },
              {
                type: 'image_url',
                image_url: { url: imageUrl },
              },
            ],
          },
        ],
        temperature: 0.7,
      });

      const description = response.choices[0]?.message?.content;
      if (!description) throw new Error('Пустой ответ от ИИ');

      return description;
    } catch (error) {
      console.error('AI Error:', error);
      throw new InternalServerErrorException(
        'Не удалось сгенерировать описание',
      );
    }
  }
}
