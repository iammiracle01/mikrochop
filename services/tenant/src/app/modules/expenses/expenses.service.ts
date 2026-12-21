import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@mikrochop/database';

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, query?: {
    page?: string; limit?: string; category?: string; from?: string; to?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = { tenantId };

    if (query?.category) where.category = query.category;

    if (query?.from || query?.to) {
      where.date = {};
      if (query.from) where.date.gte = new Date(query.from);
      if (query.to)   where.date.lte = new Date(query.to);
    }

    const [data, total] = await Promise.all([
      this.prisma.tenantExpense.findMany({
        where,
        skip,
        take:    limit,
        orderBy: { date: 'desc' },
      }),
      this.prisma.tenantExpense.count({ where }),
    ]);

    // Include period total in meta
    const agg = await this.prisma.tenantExpense.aggregate({
      where,
      _sum: { amount: true },
    });

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages:  Math.ceil(total / limit),
        hasNext:     skip + data.length < total,
        hasPrev:     page > 1,
        totalAmount: agg._sum.amount ?? 0,
      },
    };
  }

  async get(tenantId: string, expenseId: string) {
    const expense = await this.prisma.tenantExpense.findFirst({
      where: { id: expenseId, tenantId },
    });
    if (!expense) throw new NotFoundException('Expense not found');
    return expense;
  }

  async create(tenantId: string, data: {
    category:           string;
    amount:             number;
    currency?:          string;
    description?:       string;
    vendor?:            string;
    reference?:         string;
    date:               string;
    recordedByMemberId?: string;
  }) {
    return this.prisma.tenantExpense.create({
      data: {
        tenantId,
        category:           data.category as any,
        amount:             data.amount,
        currency:           data.currency           ?? 'NGN',
        description:        data.description        ?? null,
        vendor:             data.vendor             ?? null,
        reference:          data.reference          ?? null,
        date:               new Date(data.date),
        recordedByMemberId: data.recordedByMemberId ?? null,
      },
    });
  }

  async update(tenantId: string, expenseId: string, data: any) {
    const expense = await this.prisma.tenantExpense.findFirst({
      where: { id: expenseId, tenantId },
    });
    if (!expense) throw new NotFoundException('Expense not found');

    const updateData = { ...data };
      if (data.category) updateData.category = data.category as any;
      if (data.date)     updateData.date     = new Date(data.date);

    return this.prisma.tenantExpense.update({
      where: { id: expenseId },
      data:  updateData,
    });
  }

  async delete(tenantId: string, expenseId: string) {
    const expense = await this.prisma.tenantExpense.findFirst({
      where: { id: expenseId, tenantId },
    });
    if (!expense) throw new NotFoundException('Expense not found');

    await this.prisma.tenantExpense.delete({ where: { id: expenseId } });
    return { message: 'Expense deleted' };
  }
}