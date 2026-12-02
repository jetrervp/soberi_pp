import { Injectable } from '@nestjs/common';

@Injectable()
export class DeliveryService {
  async getShippingOptions(city: string, weight: number, totalPrice: number) {
    const options: any[] = [];

    if (totalPrice >= 5000) {
      options.push({
        provider: 'pickup',
        name: 'Самовывоз (бесплатно)',
        price: 0,
        estimatedDaysMin: 0,
        estimatedDaysMax: 1,
      });
    }

    if (city.toLowerCase() === 'москва') {
      options.push({
        provider: 'courier',
        name: 'Курьером по Москве',
        price: 300,
        estimatedDaysMin: 1,
        estimatedDaysMax: 2,
      });
    } else {
      options.push({
        provider: 'post',
        name: 'Почтой России',
        price: 500,
        estimatedDaysMin: 3,
        estimatedDaysMax: 7,
      });
    }

    return options;
  }
}
