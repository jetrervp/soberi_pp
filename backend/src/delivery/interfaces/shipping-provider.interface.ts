export interface ShippingOption {
  provider: string;
  name: string;
  price: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
}

export interface ShippingProvider {
  calculate(
    city: string,
    weight: number,
    totalPrice: number,
  ): Promise<ShippingOption[]>;
}
