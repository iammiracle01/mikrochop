import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import type {
  Bank,
  CreateSubaccountParams,
  InitParams,
  InitResult,
  PaymentProvider,
  VerifyResult,
} from './provider.types';

const BASE = 'https://api.paystack.co';

/**
 * Paystack adapter. Amounts are sent in kobo. Split settlement is achieved by
 * creating a subaccount per vendor (with the platform's % as `percentage_charge`)
 * and passing `subaccount` on initialize — Paystack then settles the vendor
 * directly and keeps the platform's cut.
 */
@Injectable()
export class PaystackService implements PaymentProvider {
  readonly name = 'paystack' as const;
  constructor(private readonly config: ConfigService) {}

  private get secret(): string {
    return this.config.get<string>('PAYSTACK_SECRET_KEY') ?? '';
  }

  get configured(): boolean {
    return this.secret.startsWith('sk_');
  }

  private async req(path: string, init?: RequestInit): Promise<any> {
    const res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.secret}`,
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json?.status) {
      throw new Error(json?.message ?? `Paystack request failed (${res.status})`);
    }
    return json.data;
  }

  async initialize(params: InitParams): Promise<InitResult> {
    const data = await this.req('/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email:        params.email,
        amount:       Math.round(params.amount * 100), // kobo
        reference:    params.reference,
        currency:     'NGN',
        callback_url: params.callbackUrl,
        metadata:     params.metadata,
        ...(params.subaccountCode ? { subaccount: params.subaccountCode } : {}),
      }),
    });
    return { checkoutUrl: data.authorization_url, reference: data.reference };
  }

  async verifyByReference(reference: string): Promise<VerifyResult> {
    const data = await this.req(`/transaction/verify/${encodeURIComponent(reference)}`);
    return {
      success:     data.status === 'success',
      amountMajor: Number(data.amount ?? 0) / 100,
      raw:         data,
    };
  }

  verifyWebhookSignature(rawBody: string, headers: Record<string, string | undefined>): boolean {
    const signature = headers['x-paystack-signature'];
    if (!this.secret || !signature) return false;
    const hash = crypto.createHmac('sha512', this.secret).update(rawBody).digest('hex');
    try {
      return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(signature));
    } catch {
      return false;
    }
  }

  async createSubaccount(p: CreateSubaccountParams): Promise<{ subaccountCode: string }> {
    const data = await this.req('/subaccount', {
      method: 'POST',
      body: JSON.stringify({
        business_name:    p.businessName,
        settlement_bank:  p.bankCode,
        account_number:   p.accountNumber,
        percentage_charge: p.platformFeePercent, // platform's cut
      }),
    });
    return { subaccountCode: data.subaccount_code };
  }

  async listBanks(): Promise<Bank[]> {
    const data = await this.req('/bank?currency=NGN');
    return (data as any[]).map((b) => ({ name: b.name, code: b.code }));
  }
}
