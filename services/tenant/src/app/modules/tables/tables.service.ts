import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@mikrochop/database';

@Injectable()
export class TablesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string) {
    return this.prisma.table.findMany({
      where:   { tenantId, isActive: true },
      include: { _count: { select: { orders: true, reservations: true } } },
      orderBy: [{ section: 'asc' }, { sortOrder: 'asc' }],
    });
  }

  async get(tenantId: string, tableId: string) {
    const table = await this.prisma.table.findFirst({
      where:   { id: tableId, tenantId },
      include: {
        orders: {
          where:   { status: { in: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY'] } },
          include: { items: { select: { id: true, productName: true, quantity: true, status: true } } },
        },
        reservations: {
          where:   { status: { in: ['PENDING', 'CONFIRMED'] }, startsAt: { gte: new Date() } },
          orderBy: { startsAt: 'asc' },
          take:    5,
        },
      },
    });
    if (!table) throw new NotFoundException('Table not found');
    return table;
  }

  async create(tenantId: string, data: {
    name:      string;
    section?:  string;
    capacity:  number;
    sortOrder?: number;
  }) {
    return this.prisma.table.create({
      data: {
        tenantId,
        name:      data.name,
        section:   data.section   ?? null,
        capacity:  data.capacity,
        sortOrder: data.sortOrder ?? 0,
      },
    });
  }

  async update(tenantId: string, tableId: string, data: any) {
    const table = await this.prisma.table.findFirst({
      where: { id: tableId, tenantId },
    });
    if (!table) throw new NotFoundException('Table not found');
    
    const updateData = { ...data };
      if (data.status) updateData.status = data.status as any;

    return this.prisma.table.update({
      where: { id: tableId },
      data:  updateData,
    });
  }

  async setStatus(tenantId: string, tableId: string, status: string) {
    const table = await this.prisma.table.findFirst({
      where: { id: tableId, tenantId },
    });
    if (!table) throw new NotFoundException('Table not found');

    return this.prisma.table.update({
      where: { id: tableId },
      data:  { status: status as any },
    });
  }

  async delete(tenantId: string, tableId: string) {
    const table = await this.prisma.table.findFirst({
      where: { id: tableId, tenantId },
    });
    if (!table) throw new NotFoundException('Table not found');

    return this.prisma.table.update({
      where: { id: tableId },
      data:  { isActive: false },
    });
  }
}