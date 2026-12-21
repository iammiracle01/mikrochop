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

const BASE = 'https://api.flutterwave.com/v3';

/**
 * Flutterwave adapter. Amounts are sent in major units (NGN). Split settlement
 * uses Flutterwave subaccounts: a subaccount is created per vendor with the
 * vendor's percentage share, then passed in `subaccounts` on initialize.
 * Webhooks are verified against the `verif-hash` header (FLW_SECRET_HASH).
 */
@Injectable()
export class FlutterwaveService implements PaymentProvider {
  readonly name = 'flutterwave' as const;
  constructor(private readonly config: ConfigService) {}

  private get secret(): string {
    return this.config.get<string>('FLW_SECRET_KEY') ?? '';
  }
  private get webhookHash(): string {
    return this.config.get<string>('FLW_SECRET_HASH') ?? '';
  }

  get configured(): boolean {
    return this.secret.length > 0;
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
    if (!res.ok || json?.status !== 'success') {
      throw new Error(json?.message ?? `Flutterwave request failed (${res.status})`);
    }
    return json.data;
  }

  async initialize(params: InitParams): Promise<InitResult> {
    const data = await this.req('/payments', {
      method: 'POST',
      body: JSON.stringify({
        tx_ref:       params.reference,
        amount:       params.amount, // naira (major units)
        currency:     'NGN',
        redirect_url: params.callbackUrl,
        customer:     { email: params.email },
        meta:         params.metadata,
        ...(params.subaccountCode ? { subaccounts: [{ id: params.subaccountCode }] } : {}),
      }),
    });
    return { checkoutUrl: data.link, reference: params.reference };
  }

  async verifyByReference(reference: string): Promise<VerifyResult> {
    const data = await this.req(
      `/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`,
    );
    return {
      success:     data.status === 'successful',
      amountMajor: Number(data.amount ?? 0),
      raw:         data,
    };
  }

  verifyWebhookSignature(_rawBody: string, headers: Record<string, string | undefined>): boolean {
    const sig = headers['verif-hash'];
    if (!this.webhookHash || !sig) return false;
    const a = Buffer.from(sig);
    const b = Buffer.from(this.webhookHash);
    if (a.length !== b.length) return false;
    try {
      return crypto.timingSafeEqual(a, b);
    } catch {
      return false;
    }
  }

  async createSubaccount(p: CreateSubaccountParams): Promise<{ subaccountCode: string }> {
    // Flutterwave subaccount split_value = the share the VENDOR (subaccount)
    // receives; the platform keeps the remainder.
    const vendorShare = Math.max(0, (100 - p.platformFeePercent) / 100);
    const data = await this.req('/subaccounts', {
      method: 'POST',
      body: JSON.stringify({
        account_bank:   p.bankCode,
        account_number: p.accountNumber,
        business_name:  p.businessName,
        business_email: p.email,
        country:        'NG',
        split_type:     'percentage',
        split_value:    vendorShare,
      }),
    });
    return { subaccountCode: data.subaccount_id };
  }

  async listBanks(): Promise<Bank[]> {
    const data = await this.req('/banks/NG');
    return (data as any[]).map((b) => ({ name: b.name, code: b.code }));
  }
}
