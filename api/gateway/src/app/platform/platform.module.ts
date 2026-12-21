import { Module, OnModuleInit, Inject } from '@nestjs/common';
import { ClientsModule, Transport, ClientProxy } from '@nestjs/microservices';
import { PLATFORM_SERVICE, AUTH_SERVICE, TENANT_SERVICE, MEDIA_SERVICE, QUEUES } from '@mikrochop/shared';
import { PlatformStatsController }         from './controllers/stats.controller';
import { PlatformTenantsController }       from './controllers/tenants.controller';
import { PlatformTeamController }          from './controllers/team.controller';
import { PlatformInquiriesController }     from './controllers/inquiries.controller';
import { PlatformTicketsController }       from './controllers/tickets.controller';
import { PlatformAnnouncementsController } from './controllers/announcements.controller';
import { PlatformAuditController }         from './controllers/audit.controller';
import { PlatformUsersController }         from './controllers/users.controller';
import { PlatformOrdersController }        from './controllers/orders.controller';
import { PlatformTransactionsController }  from './controllers/transactions.controller';
import { PlatformProductsController }      from './controllers/products.controller';
import { PlatformReviewsController }       from './controllers/reviews.controller';
import { PlatformSuppliersController }     from './controllers/suppliers.controller';
import { PlatformReceiptsController }      from './controllers/receipts.controller';
import { PlatformCategoriesController }    from './controllers/categories.controller';
import { PlatformIngredientsController }   from './controllers/ingredients.controller';
import { PlatformGuard }                   from '../../lib/guards/platform.guard';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: PLATFORM_SERVICE,
        useFactory: () => ({
          transport: Transport.RMQ,
          options: { urls: [process.env.RABBITMQ_URL ?? 'amqp://localhost:5672'], queue: QUEUES.PLATFORM, queueOptions: { durable: true } },
        }),
      },
      {
        name: AUTH_SERVICE,
        useFactory: () => ({
          transport: Transport.RMQ,
          options: { urls: [process.env.RABBITMQ_URL ?? 'amqp://localhost:5672'], queue: QUEUES.AUTH, queueOptions: { durable: true } },
        }),
      },
      {
        name: TENANT_SERVICE,
        useFactory: () => ({
          transport: Transport.RMQ,
          options: { urls: [process.env.RABBITMQ_URL ?? 'amqp://localhost:5672'], queue: QUEUES.TENANT, queueOptions: { durable: true } },
        }),
      },
      {
        name: MEDIA_SERVICE,
        useFactory: () => ({
          transport: Transport.RMQ,
          options: { urls: [process.env.RABBITMQ_URL ?? 'amqp://localhost:5672'], queue: QUEUES.MEDIA, queueOptions: { durable: true } },
        }),
      },
    ]),
  ],
  providers: [PlatformGuard],
  controllers: [
    PlatformStatsController,
    PlatformTenantsController,
    PlatformTeamController,
    PlatformInquiriesController,
    PlatformTicketsController,
    PlatformAnnouncementsController,
    PlatformAuditController,
    PlatformUsersController,
    PlatformOrdersController,
    PlatformTransactionsController,
    PlatformProductsController,
    PlatformReviewsController,
    PlatformSuppliersController,
    PlatformReceiptsController,
    PlatformCategoriesController,
    PlatformIngredientsController,
  ],
})
export class PlatformGatewayModule implements OnModuleInit {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly platform: ClientProxy,
    @Inject(AUTH_SERVICE)     private readonly auth:     ClientProxy,
    @Inject(TENANT_SERVICE)   private readonly tenant:   ClientProxy,
    @Inject(MEDIA_SERVICE)    private readonly media:    ClientProxy,
  ) {}

  async onModuleInit() {
    await Promise.allSettled([
      this.platform.connect(),
      this.auth.connect(),
      this.tenant.connect(),
      this.media.connect(),
    ]);
  }
}