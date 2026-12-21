import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@mikrochop/database';
import { TenantService } from '../tenant/tenant.service';

@Injectable()
export class ReservationsService {
  constructor(
    private readonly prisma:        PrismaService,
    private readonly tenantService: TenantService,
  ) {}

  async list(tenantId: string, query?: {
    status?: string; tableId?: string; from?: string; to?: string;
  }) {
    const where: any = { tenantId };

    if (query?.status)  where.status  = query.status;
    if (query?.tableId) where.tableId = query.tableId;

    if (query?.from || query?.to) {
      where.startsAt = {};
      if (query.from) where.startsAt.gte = new Date(query.from);
      if (query.to)   where.startsAt.lte = new Date(query.to);
    }

    return this.prisma.reservation.findMany({
      where,
      include: {
        table:    { select: { id: true, name: true, section: true } },
        customer: { select: { id: true, fullName: true, phone: true } },
      },
      orderBy: { startsAt: 'asc' },
    });
  }

  async get(tenantId: string, reservationId: string) {
    const reservation = await this.prisma.reservation.findFirst({
      where:   { id: reservationId, tenantId },
      include: {
        table:    true,
        customer: true,
      },
    });
    if (!reservation) throw new NotFoundException('Reservation not found');
    return reservation;
  }

  async create(tenantIdOrSlug: string, data: {
    tableId?:    string;
    customerId?: string;
    guestName:   string;
    guestEmail?: string;
    guestPhone?: string;
    guestCount:  number;
    startsAt:    string;
    endsAt:      string;
    notes?:      string;
  }) {

    const tenantId = await this.tenantService.resolveTenantId(tenantIdOrSlug)
    const startsAt = new Date(data.startsAt);
    const endsAt   = new Date(data.endsAt);

    if (endsAt <= startsAt) {
      throw new BadRequestException('End time must be after start time');
    }

    // Conflict detection for specific table bookings
    if (data.tableId) {
      const conflict = await this.prisma.reservation.findFirst({
        where: {
          tenantId,
          tableId: data.tableId,
          status:  { in: ['PENDING', 'CONFIRMED'] },
          OR: [
            { startsAt: { lte: startsAt }, endsAt: { gt: startsAt } },
            { startsAt: { lt:  endsAt   }, endsAt: { gte: endsAt   } },
            { startsAt: { gte: startsAt }, endsAt: { lte: endsAt   } },
          ],
        },
      });

      if (conflict) {
        throw new ConflictException('Table is already reserved for this time slot');
      }
    }

    return this.prisma.reservation.create({
      data: {
        tenantId,
        tableId:    data.tableId    ?? null,
        customerId: data.customerId ?? null,
        guestName:  data.guestName,
        guestEmail: data.guestEmail ?? null,
        guestPhone: data.guestPhone ?? null,
        guestCount: data.guestCount,
        startsAt,
        endsAt,
        notes: data.notes ?? null,
      },
    });
  }

  async update(tenantId: string, reservationId: string, data: any) {
    const reservation = await this.prisma.reservation.findFirst({
      where: { id: reservationId, tenantId },
    });
    if (!reservation) throw new NotFoundException('Reservation not found');

      const updateData = { ...data };
        if (data.status) updateData.status = data.status as any;
        if (data.startsAt) updateData.startsAt = new Date(data.startsAt);
        if (data.endsAt)   updateData.endsAt   = new Date(data.endsAt);

    return this.prisma.reservation.update({
      where: { id: reservationId },
      data:  updateData,
    });
  }

  async cancel(tenantId: string, reservationId: string, reason?: string) {
    const reservation = await this.prisma.reservation.findFirst({
      where: { id: reservationId, tenantId },
    });
    if (!reservation) throw new NotFoundException('Reservation not found');

    if (['CANCELLED', 'NO_SHOW', 'COMPLETED'].includes(reservation.status)) {
      throw new BadRequestException('Reservation is already closed');
    }

    return this.prisma.reservation.update({
      where: { id: reservationId },
      data:  {
        status:       'CANCELLED',
        cancelReason: reason      ?? null,
        cancelledAt:  new Date(),
      },
    });
  }

  async checkSlots(tenantIdOrSlug: string, query?: { date?: string; tableId?: string }) {

    const tenantId = await this.tenantService.resolveTenantId(tenantIdOrSlug)
    if (!query?.date) {
      throw new BadRequestException('Date is required for slot checking');
    }

    const date      = new Date(query.date);
    const dayStart  = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const dayEnd    = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59);

    const where: any = {
      tenantId,
      status:   { in: ['PENDING', 'CONFIRMED'] },
      startsAt: { gte: dayStart, lte: dayEnd },
    };

    if (query.tableId) where.tableId = query.tableId;

    const reservations = await this.prisma.reservation.findMany({
      where,
      select: {
        tableId:  true,
        startsAt: true,
        endsAt:   true,
        status:   true,
      },
      orderBy: { startsAt: 'asc' },
    });

    // Return available tables for the day
    const allTables = await this.prisma.table.findMany({
      where:  { tenantId, isActive: true, ...(query.tableId && { id: query.tableId }) },
      select: { id: true, name: true, section: true, capacity: true },
    });

    return {
      date:         query.date,
      reservations,
      tables:       allTables,
    };
  }
}