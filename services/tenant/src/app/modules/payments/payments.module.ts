import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { PaymentsService }    from './payments.service';
import { PaystackService }    from './paystack.service';
import { FlutterwaveService } from './flutterwave.service';
import { PaymentProviderFactory } from './payment-provider.factory';
import { ReceiptsModule } from '../receipts/receipts.module';

@Module({
  imports:     [ReceiptsModule],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    PaystackService,
    FlutterwaveService,
    PaymentProviderFactory,
  ],
})
export class PaymentsModule {}
