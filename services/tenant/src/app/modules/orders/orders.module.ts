import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService }    from './orders.service';
import { TenantModule } from '../tenant/tenant.module';

@Module({imports:     [TenantModule],  controllers: [OrdersController], providers: [OrdersService] })
export class OrdersModule {}