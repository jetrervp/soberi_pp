import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { StoresModule } from './stores/stores.module';
import { GoodsModule } from './goods/goods.module';
import { OrdersModule } from './orders/orders.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { CouponsModule } from './coupons/coupons.module';
import { ClientOrdersModule } from './client-orders/client-orders.module';
import { PaymentsModule } from './payments/payments.module';
import { YookassaModule } from '@companix/yookassa';
import { DeliveryModule } from './delivery/delivery.module';
import { AdminModule } from './admin/admin.module';
import { NewsModule } from './news/news.module';
import { AiModule } from './ai/ai.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    StoresModule,
    GoodsModule,
    OrdersModule,
    AnalyticsModule,
    CouponsModule,
    ClientOrdersModule,
    YookassaModule.forRoot({
      shopId: process.env.YOOKASSA_SHOP_ID!,
      apiKey: process.env.YOOKASSA_API_KEY!,
    }),
    PaymentsModule,
    DeliveryModule,
    AdminModule,
    NewsModule,
    AiModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
