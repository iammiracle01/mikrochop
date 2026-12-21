import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaystackService } from './paystack.service';
import { FlutterwaveService } from './flutterwave.service';
import type { PaymentProvider, ProviderName } from './provider.types';

/**
 * Resolves a payment provider by name. Tenants can pick a provider
 * (Tenant.paymentProvider); otherwise the platform default is used.
 */
@Injectable()
export class PaymentProviderFactory {
  constructor(
    private readonly paystack: PaystackService,
    private readonly flutterwave: FlutterwaveService,
    private readonly config: ConfigService,
  ) {}

  /** Default provider for the platform (env override, else paystack). */
  get defaultName(): ProviderName {
    const v = (this.config.get<string>('DEFAULT_PAYMENT_PROVIDER') ?? 'paystack').toLowerCase();
    return v === 'flutterwave' ? 'flutterwave' : 'paystack';
  }

  get(name?: string | null): PaymentProvider {
    const choice = (name ?? this.defaultName).toLowerCase();
    return choice === 'flutterwave' ? this.flutterwave : this.paystack;
  }

  all(): PaymentProvider[] {
    return [this.paystack, this.flutterwave];
  }
}
