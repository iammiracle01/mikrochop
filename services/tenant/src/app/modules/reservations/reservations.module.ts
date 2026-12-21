import { Module } from '@nestjs/common';
import { ReservationsController } from './reservations.controller';
import { ReservationsService }    from './reservations.service';
import { TenantModule } from '../tenant/tenant.module';

@Module({imports:     [TenantModule],  controllers: [ReservationsController], providers: [ReservationsService] })
export class ReservationsModule {}