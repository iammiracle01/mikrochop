import { Module, OnModuleInit, Inject } from '@nestjs/common';
import { ClientsModule, Transport, ClientProxy } from '@nestjs/microservices';
import {
  TENANT_SERVICE,
  PLATFORM_SERVICE,
  AUTH_SERVICE,
  QUEUES,
} from '@mikrochop/shared';
import { TenantGuard }              from '../../lib/guards/tenant.guard';
import { TenantRolesGuard }         from '../../lib/guards/tenant-roles.guard';
import { RealtimeModule } from '../realtime/realtime.module';
import { TenantStorefrontController } from './controllers/storefront.controller';
import { TenantProfileController }    from './controllers/profile.controller';
import { TenantMemberController }     from './controllers/member.controller';
import { TenantCustomerController }   from './controllers/customer.controller';
import { TenantCategoryController }   from './controllers/category.controller';
import { TenantProductController }    from './controllers/product.controller';
import { TenantVariantController }    from './controllers/variant.controller';
import { TenantSupplierController }   from './controllers/supplier.controller';
import { TenantIngredientController } from './controllers/ingredient.controller';
import { TenantStockController }      from './controllers/stock.controller';
import { TenantTableController }      from './controllers/table.controller';
import { TenantReservationController } from './controllers/reservation.controller';
import { TenantOrderController }      from './controllers/order.controller';
import { TenantPaymentController }    from './controllers/payment.controller';
import { TenantReceiptController }    from './controllers/receipt.controller';
import { TenantReviewController }     from './controllers/review.controller';
import { TenantMessageController }    from './controllers/message.controller';
import { TenantShiftController }      from './controllers/shift.controller';
import { TenantExpenseController }    from './controllers/expense.controller';
import { TenantNotificationController } from './controllers/notification.controller';
import { TenantTicketController }     from './controllers/ticket.controller';
import { TenantAnnouncementsController } from './controllers/announcements.controller';
import { TenantOnboardingController } from './controllers/onboarding.controller';
import { MarketplaceController }       from './controllers/marketplace.controller';
import { PaystackWebhookController }    from './controllers/paystack-webhook.controller';
import { FlutterwaveWebhookController } from './controllers/flutterwave-webhook.controller';
import { InviteController }             from './controllers/invite.controller';

@Module({
  imports: [
    RealtimeModule,
    ClientsModule.registerAsync([
      {
        name: TENANT_SERVICE,
        useFactory: () => ({
          transport: Transport.RMQ,
          options: {
            urls:         [process.env.RABBITMQ_URL ?? 'amqp://localhost:5672'],
            queue:        QUEUES.TENANT,
            queueOptions: { durable: true },
          },
        }),
      },
      {
        name: PLATFORM_SERVICE,
        useFactory: () => ({
          transport: Transport.RMQ,
          options: {
            urls:         [process.env.RABBITMQ_URL ?? 'amqp://localhost:5672'],
            queue:        QUEUES.PLATFORM,
            queueOptions: { durable: true },
          },
        }),
      },
      {
        name: AUTH_SERVICE,
        useFactory: () => ({
          transport: Transport.RMQ,
          options: {
            urls:         [process.env.RABBITMQ_URL ?? 'amqp://localhost:5672'],
            queue:        QUEUES.AUTH,
            queueOptions: { durable: true },
          },
        }),
      },
    ]),
  ],
  providers: [TenantGuard, TenantRolesGuard],
  controllers: [
    TenantProfileController,
    TenantMemberController,
    TenantCustomerController,
    TenantCategoryController,
    TenantProductController,
    TenantVariantController,
    TenantSupplierController,
    TenantIngredientController,
    TenantStockController,
    TenantTableController,
    TenantReservationController,
    TenantOrderController,
    TenantPaymentController,
    TenantReceiptController,
    TenantReviewController,
    TenantMessageController,
    TenantShiftController,
    TenantExpenseController,
    TenantNotificationController,
    TenantTicketController,
    TenantOnboardingController,
    TenantAnnouncementsController,
    TenantStorefrontController,
    MarketplaceController,
    PaystackWebhookController,
    FlutterwaveWebhookController,
    InviteController,
  ],
})
export class TenantGatewayModule implements OnModuleInit {
  constructor(
    @Inject(TENANT_SERVICE)   private readonly tenantClient:   ClientProxy,
    @Inject(PLATFORM_SERVICE) private readonly platformClient: ClientProxy,
    @Inject(AUTH_SERVICE)     private readonly authClient:     ClientProxy,
  ) {}

  async onModuleInit() {
    try {
      // Connect all clients in parallel
      await Promise.all([
        this.tenantClient.connect(),
        this.platformClient.connect(),
        this.authClient.connect(),
      ]);
    } catch {
      // Will retry automatically on first request
    }
  }
}