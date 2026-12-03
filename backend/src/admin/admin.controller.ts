import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtGuard } from '../common/guards/auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { PlatformRole, StoreStatus } from '@prisma/client';

@ApiTags('Админ-панель платформы')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtGuard, RolesGuard)
@Roles(PlatformRole.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stores')
  @ApiOperation({ summary: 'Получить все магазины (для модерации)' })
  getAllStores(@Query('status') status?: StoreStatus) {
    return this.adminService.getAllStores(status);
  }

  @Patch('stores/:id/status')
  @ApiOperation({ summary: 'Изменить статус магазина' })
  async updateStoreStatus(
    @Param('id') storeId: string,
    @Body('status') status: StoreStatus,
  ) {
    return this.adminService.updateStoreStatus(storeId, status);
  }

  @Get('users')
  @ApiOperation({ summary: 'Получить список всех пользователей' })
  getAllUsers() {
    return this.adminService.getAllUsers();
  }

  @Patch('users/:id/block')
  @ApiOperation({ summary: 'Заблокировать / разблокировать пользователя' })
  async toggleUserBlock(
    @Param('id') userId: string,
    @Body('isBlocked') isBlocked: boolean,
  ) {
    return this.adminService.toggleUserBlock(userId, isBlocked);
  }

  @Patch('users/:id/role')
  @Roles(PlatformRole.OWNER)
  @ApiOperation({ summary: 'Назначить роль ADMIN или USER' })
  async changeUserRole(
    @Param('id') userId: string,
    @Body('role') role: PlatformRole,
  ) {
    return this.adminService.changeUserRole(userId, role);
  }

  @Get('goods')
  @ApiOperation({ summary: 'Получить все товары на платформе' })
  getAllGoods() {
    return this.adminService.getAllGoods();
  }

  @Patch('goods/:id/active')
  @ApiOperation({ summary: 'Включить/выключить товар' })
  toggleGoodActive(
    @Param('id') goodId: string,
    @Body('isActive') isActive: boolean,
  ) {
    return this.adminService.toggleGoodActive(goodId, isActive);
  }

  @Get('finance')
  @ApiOperation({ summary: 'Финансовая статистика' })
  getFinancialStats() {
    return this.adminService.getFinancialStats();
  }
}
