export type ProviderName = 'paystack' | 'flutterwave';

export interface InitParams {
  email: string;
  /** Amount in major units (NGN). Adapters convert to the provider's unit. */
  amount: number;
  reference: string;
  callbackUrl?: string;
  metadata?: Record<string, unknown>;
  /** Vendor subaccount code for split settlement (single-account if absent). */
  subaccountCode?: string;
}

export interface InitResult {
  /** Hosted checkout URL to redirect the customer to. */
  checkoutUrl: string;
  reference: string;
}

export interface VerifyResult {
  success: boolean;
  /** Amount actually paid, in major units (NGN). */
  amountMajor: number;
  raw: unknown;
}

export interface CreateSubaccountParams {
  businessName: string;
  email: string;
  bankCode: string;
  accountNumber: string;
  /** Platform's cut as a percentage of each transaction (e.g. 5 = 5%). */
  platformFeePercent: number;
}

export interface Bank {
  name: string;
  code: string;
}

/**
 * Common interface every payment provider implements. Lets the payments
 * service treat Paystack and Flutterwave identically; the split/subaccount
 * mechanics differ per provider but the surface is the same.
 */
export interface PaymentProvider {
  readonly name: ProviderName;
  /** Whether the provider has the keys it needs. */
  readonly configured: boolean;

  initialize(params: InitParams): Promise<InitResult>;
  verifyByReference(reference: string): Promise<VerifyResult>;
  /** Validate an incoming webhook against its signature header(s). */
  verifyWebhookSignature(rawBody: string, headers: Record<string, string | undefined>): boolean;

  /** Create a vendor settlement subaccount; returns its provider code. */
  createSubaccount(params: CreateSubaccountParams): Promise<{ subaccountCode: string }>;
  /** List banks for the account-details form. */
  listBanks(): Promise<Bank[]>;
}

export const PAYMENT_PROVIDERS = 'PAYMENT_PROVIDERS';
