import { Module } from '@nestjs/common';
import { ReviewsController } from './reviews.controller';
import { ReviewsService }    from './reviews.service';
import { TenantModule } from '../tenant/tenant.module';

@Module({imports:     [TenantModule],  controllers: [ReviewsController], providers: [ReviewsService] })
export class ReviewsModule {}