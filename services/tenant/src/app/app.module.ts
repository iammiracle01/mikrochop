// services/tenant/src/app/app.module.ts

import * as path              from 'path';
import { Module }             from '@nestjs/common';
import { ConfigModule }       from '@nestjs/config';
import { PrismaModule }       from '@mikrochop/database';
import { TenantModule }       from './modules/tenant/tenant.module';
import { CategoriesModule }   from './modules/categories/categories.module';
import { CustomersModule }    from './modules/customers/customers.module';
import { ExpensesModule }     from './modules/expenses/expenses.module';
import { InventoryModule }    from './modules/inventory/inventory.module';
import { ReceiptsModule }     from './modules/receipts/receipts.module';
import { MessagesModule }      from './modules/messages/messages.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OrdersModule }       from './modules/orders/orders.module';
import { PaymentsModule }     from './modules/payments/payments.module';
import { ProductsModule }     from './modules/products/products.module';
import { ReservationsModule } from './modules/reservations/reservations.module';
import { ReviewsModule }      from './modules/reviews/reviews.module';
import { ShiftsModule }       from './modules/shifts/shifts.module';
import { StaffModule }        from './modules/staff/staff.module';
import { TablesModule }       from './modules/tables/tables.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Walk up from services/tenant/src/app → monorepo root
      envFilePath: path.resolve(__dirname, '../../../../.env'),
    }),
    PrismaModule,
    TenantModule,
    StaffModule,
    ShiftsModule,
    CustomersModule,
    CategoriesModule,
    ProductsModule,
    InventoryModule,
    TablesModule,
    ReservationsModule,
    OrdersModule,
    PaymentsModule,
    ReceiptsModule,
    ReviewsModule,
    MessagesModule,
    ExpensesModule,
    NotificationsModule,
  ],
})
export class AppModule {}