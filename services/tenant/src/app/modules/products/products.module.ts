import { Module }        from '@nestjs/common';
import { ProductsController } from './products.controller';
import { ProductsService }    from './products.service';
import { ProductsCleanupCron } from './products.cron';
import { TenantModule }       from '../tenant/tenant.module';

@Module({
  imports:     [TenantModule],
  controllers: [ProductsController],
  providers:   [ProductsService, ProductsCleanupCron],
})
export class ProductsModule {}