import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '@mikrochop/database';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, query?: {
    page?: string; limit?: string; search?: string;
  }) {
    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = { tenantId };

    if (query?.search) {
      where.OR = [
        { fullName: { contains: query.search, mode: 'insensitive' } },
        { email:    { contains: query.search, mode: 'insensitive' } },
        { phone:    { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.tenantCustomer.findMany({
        where,
        skip,
        take:    limit,
        orderBy: { totalSpent: 'desc' },
      }),
      this.prisma.tenantCustomer.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext:    skip + data.length < total,
        hasPrev:    page > 1,
      },
    };
  }

  async get(tenantId: string, customerId: string) {
    const customer = await this.prisma.tenantCustomer.findFirst({
      where:   { id: customerId, tenantId },
      include: {
        orders: {
          take:    10,
          orderBy: { createdAt: 'desc' },
          select:  { id: true, orderNumber: true, status: true, total: true, createdAt: true },
        },
        reviews: {
          take:    5,
          orderBy: { createdAt: 'desc' },
          select:  { id: true, rating: true, comment: true, createdAt: true },
        },
      },
    });
    if (!customer) throw new NotFoundException('Customer not found');
    return customer;
  }

  async create(tenantId: string, data: {
    fullName:     string;
    email?:       string;
    phone?:       string;
    isGuest?:     boolean;
    notes?:       string;
    tags?:        string[];
    dietaryNotes?: string;
  }) {
    // Check for duplicate email within tenant
    if (data.email) {
      const existing = await this.prisma.tenantCustomer.findFirst({
        where: { tenantId, email: data.email },
      });
      if (existing) throw new ConflictException('Customer with this email already exists');
    }

    return this.prisma.tenantCustomer.create({
      data: {
        tenantId,
        fullName:     data.fullName,
        email:        data.email        ?? null,
        phone:        data.phone        ?? null,
        isGuest:      data.isGuest      ?? false,
        notes:        data.notes        ?? null,
        tags:         data.tags         ?? [],
        dietaryNotes: data.dietaryNotes ?? null,
      },
    });
  }

  async update(tenantId: string, customerId: string, data: any) {
    const customer = await this.prisma.tenantCustomer.findFirst({
      where: { id: customerId, tenantId },
    });
    if (!customer) throw new NotFoundException('Customer not found');

    return this.prisma.tenantCustomer.update({
      where: { id: customerId },
      data,
    });
  }

  async delete(tenantId: string, customerId: string) {
    const customer = await this.prisma.tenantCustomer.findFirst({
      where: { id: customerId, tenantId },
    });
    if (!customer) throw new NotFoundException('Customer not found');

    await this.prisma.tenantCustomer.delete({ where: { id: customerId } });
    return { message: 'Customer deleted' };
  }
}