import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@mikrochop/database';
import type { PaymentStatus } from '@mikrochop/database';
import { PaymentProviderFactory } from './payment-provider.factory';
import { notifyTenant } from '../../common/notify';
import { ReceiptsService } from '../receipts/receipts.service';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly providers: PaymentProviderFactory,
    private readonly config: ConfigService,
    private readonly receipts: ReceiptsService,
  ) {}

  /** Platform's cut per transaction, as a percentage. */
  private get platformFeePercent(): number {
    return Number(this.config.get('PLATFORM_FEE_PERCENT') ?? 5);
  }

  // ── Online card payment (Paystack) ──────────────────────────────────────────

  /**
   * Start a Paystack transaction for an order. Creates/updates a PENDING
   * payment row keyed by the reference, then returns the hosted checkout URL.
   */
  async initOrderPayment(data: { orderId: string; email?: string; callbackUrl?: string }) {
    // orderId is a globally-unique cuid, so looking it up directly is safe.
    const order = await this.prisma.order.findUnique({
      where:   { id: data.orderId },
      include: {
        payments: true,
        tenant: {
          select: {
            paymentProvider:       true,
            paystackSubaccount:    true,
            flutterwaveSubaccount: true,
          },
        },
      },
    });
    if (!order) throw new NotFoundException('Order not found');

    if (order.payments.some((p) => p.status === 'COMPLETED')) {
      return { alreadyPaid: true, orderId: order.id };
    }

    const provider = this.providers.get(order.tenant.paymentProvider);
    if (!provider.configured) {
      throw new BadRequestException('Online payments are not configured');
    }

    const amount = Number(order.total);
    if (amount <= 0) throw new BadRequestException('Order total must be greater than zero');

    const email = data.email || order.customerEmail || 'customer@mikrochop.app';
    const reference = `MKC-${order.orderNumber.replace(/[^A-Za-z0-9]/g, '')}-${crypto
      .randomBytes(5)
      .toString('hex')}`;

    // Vendor subaccount for split settlement (single-account if not registered).
    const subaccountCode =
      provider.name === 'flutterwave'
        ? order.tenant.flutterwaveSubaccount
        : order.tenant.paystackSubaccount;

    // Reuse an existing pending row for this provider (retries) or create one.
    const existing = order.payments.find(
      (p) => p.provider === provider.name && p.status === 'PENDING',
    );
    const payment = existing
      ? await this.prisma.payment.update({
          where: { id: existing.id },
          data:  { transactionId: reference, amount: order.total },
        })
      : await this.prisma.payment.create({
          data: {
            orderId:       order.id,
            amount:        order.total,
            currency:      order.currency,
            method:        'CARD' as any,
            status:        'PENDING' as any,
            provider:      provider.name,
            transactionId: reference,
          },
        });

    const init = await provider.initialize({
      email,
      amount,
      reference,
      callbackUrl: data.callbackUrl,
      metadata: { orderId: order.id, orderNumber: order.orderNumber, tenantId: order.tenantId },
      subaccountCode: subaccountCode ?? undefined,
    });

    return {
      authorizationUrl: init.checkoutUrl,
      reference:        init.reference,
      paymentId:        payment.id,
      orderId:          order.id,
      provider:         provider.name,
    };
  }

  /**
   * Confirm a Paystack payment by reference — used by both the webhook and the
   * client-side return verify. Re-verifies with Paystack, marks the payment
   * COMPLETED, and confirms the order. Idempotent.
   */
  async settleByReference(reference: string) {
    const payment = await this.prisma.payment.findFirst({
      where:   { transactionId: reference },
      include: { order: true },
    });
    if (!payment) return { settled: false, reason: 'not_found' as const };

    const meta = {
      orderId:     payment.orderId,
      tenantId:    payment.order.tenantId,
      orderNumber: payment.order.orderNumber,
    };

    if (payment.status === 'COMPLETED') {
      return { settled: true, alreadySettled: true, ...meta };
    }

    const provider = this.providers.get(payment.provider);
    let result;
    try {
      result = await provider.verifyByReference(reference);
    } catch {
      return { settled: false, reason: 'verify_failed' as const };
    }

    if (!result.success) {
      return { settled: false, reason: 'unsuccessful' as const, ...meta };
    }

    // Guard against under-payment / tampering (compare in major units).
    if (result.amountMajor + 0.01 < Number(payment.amount)) {
      return { settled: false, reason: 'amount_mismatch' as const, ...meta };
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data:  { status: 'COMPLETED' as PaymentStatus, paidAt: new Date(), providerData: result.raw as any },
      });
      if (payment.order.status === 'PENDING') {
        await tx.order.update({
          where: { id: payment.orderId },
          data:  { status: 'CONFIRMED', confirmedAt: new Date() },
        });
      }
    });

    notifyTenant(this.prisma, payment.order.tenantId, {
      type:    'ORDER',
      title:   'Payment received',
      message: `${payment.order.orderNumber} · ${payment.order.currency} ${Number(payment.amount).toLocaleString()}`,
      data:    { orderId: payment.orderId, orderNumber: payment.order.orderNumber },
    });

    // Generate receipt immediately on payment — best-effort, non-blocking.
    this.receipts.generate(payment.order.tenantId, payment.orderId).catch(() => null);

    return { settled: true, ...meta };
  }

  // ── Vendor split settlement (subaccounts) ───────────────────────────────────

  /** Banks for the account-details form, for the chosen provider. */
  async listBanks(providerName?: string) {
    const provider = this.providers.get(providerName);
    if (!provider.configured) throw new BadRequestException(`${provider.name} is not configured`);
    return provider.listBanks();
  }

  /**
   * Register a tenant's bank account as a provider subaccount so future order
   * payments settle directly to the vendor (minus the platform fee).
   */
  async registerSubaccount(
    tenantId: string,
    data: { provider?: string; bankCode: string; accountNumber: string },
  ) {
    const tenant = await this.prisma.tenant.findUnique({
      where:  { id: tenantId },
      select: { id: true, name: true, email: true },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');

    const provider = this.providers.get(data.provider);
    if (!provider.configured) throw new BadRequestException(`${provider.name} is not configured`);

    const { subaccountCode } = await provider.createSubaccount({
      businessName:       tenant.name,
      email:              tenant.email ?? `${tenantId}@mikrochop.app`,
      bankCode:           data.bankCode,
      accountNumber:      data.accountNumber,
      platformFeePercent: this.platformFeePercent,
    });

    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        paymentProvider:   provider.name,
        bankCode:          data.bankCode,
        bankAccountNumber: data.accountNumber,
        ...(provider.name === 'flutterwave'
          ? { flutterwaveSubaccount: subaccountCode }
          : { paystackSubaccount: subaccountCode }),
      },
    });

    return { provider: provider.name, subaccountCode, feePercent: this.platformFeePercent };
  }

  async list(tenantId: string, query?: { orderId?: string; status?: string }) {
    const where: any = { order: { tenantId } };

    if (query?.orderId) where.orderId = query.orderId;
    if (query?.status)  where.status  = query.status as any;

    return this.prisma.payment.findMany({
      where,
      include: {
        order: {
          select: {
            id: true, orderNumber: true, total: true,
            customerName: true, type: true, source: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(tenantId: string, paymentId: string) {
    const payment = await this.prisma.payment.findFirst({
      where:   { id: paymentId, order: { tenantId } },
      include: {
        order: {
          select: {
            id: true, orderNumber: true, total: true,
            customerName: true, type: true, source: true,
          },
        },
      },
    });
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  async create(tenantId: string, data: {
    orderId:        string;
    amount:         number;
    method:         string;
    provider?:      string;
    transactionId?: string;
    providerData?:  any;
  }) {
    const order = await this.prisma.order.findFirst({
      where: { id: data.orderId, tenantId },
    });
    if (!order) throw new NotFoundException('Order not found');

    return this.prisma.payment.create({
      data: {
        orderId:       data.orderId,
        amount:        data.amount,
        currency:      order.currency,
        method:        data.method as any,        
        status:        'PENDING' as any,          
        provider:      data.provider      ?? null,
        transactionId: data.transactionId ?? null,
        providerData:  data.providerData  ?? null,
      },
    });
  }

  async verify(tenantId: string, paymentId: string) {
    const payment = await this.prisma.payment.findFirst({
      where:   { id: paymentId, order: { tenantId } },
      include: { order: { select: { tenantId: true } } },
    });
    if (!payment) throw new NotFoundException('Payment not found');

    if (payment.status === 'COMPLETED') return payment;

    const updated = await this.prisma.payment.update({
      where: { id: paymentId },
      data:  { status: 'COMPLETED' as PaymentStatus, paidAt: new Date() },
    });

    // Generate receipt immediately — best-effort, non-blocking.
    this.receipts.generate(tenantId, payment.orderId).catch(() => null);

    return updated;
  }

  async refund(
    tenantId:  string,
    paymentId: string,
    amount?:   number,
    reason?:   string,
  ) {
    const payment = await this.prisma.payment.findFirst({
      where: { id: paymentId, order: { tenantId } },
    });
    if (!payment) throw new NotFoundException('Payment not found');

    if (payment.status !== 'COMPLETED') {
      throw new BadRequestException('Can only refund completed payments');
    }

    const refundAmount    = amount ?? Number(payment.amount);
    const alreadyRefunded = Number(payment.refundedAmount);

    if (refundAmount + alreadyRefunded > Number(payment.amount)) {
      throw new BadRequestException('Refund amount exceeds payment amount');
    }

    const isFullRefund = refundAmount + alreadyRefunded >= Number(payment.amount);

    return this.prisma.payment.update({
      where: { id: paymentId },
      data:  {
        status:         (isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED') as PaymentStatus,
        refundedAmount: { increment: refundAmount },
        refundReason:   reason ?? null,
      },
    });
  }
}