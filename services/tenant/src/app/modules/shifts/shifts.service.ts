import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@mikrochop/database';

@Injectable()
export class ShiftsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, query?: {
    memberId?: string; status?: string; from?: string; to?: string;
  }) {
    const where: any = { tenantId };

    if (query?.memberId) where.memberId = query.memberId;
    if (query?.status)   where.status   = query.status;

    if (query?.from || query?.to) {
      where.scheduledStart = {};
      if (query.from) where.scheduledStart.gte = new Date(query.from);
      if (query.to)   where.scheduledStart.lte = new Date(query.to);
    }

    return this.prisma.shift.findMany({
      where,
      include: {
        member: {
          include: {
            user: {
              select: { id: true, firstName: true, lastName: true, avatar: true },
            },
          },
        },
      },
      orderBy: { scheduledStart: 'asc' },
    });
  }

  async get(tenantId: string, shiftId: string) {
    const shift = await this.prisma.shift.findFirst({
      where:   { id: shiftId, tenantId },
      include: {
        member: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true } },
          },
        },
      },
    });
    if (!shift) throw new NotFoundException('Shift not found');
    return shift;
  }

  async create(tenantId: string, data: {
    memberId:       string;
    scheduledStart: string;
    scheduledEnd:   string;
    notes?:         string;
  }) {
    // Verify member belongs to tenant
    const member = await this.prisma.tenantMember.findFirst({
      where: { id: data.memberId, tenantId },
    });
    if (!member) throw new NotFoundException('Staff member not found');

    return this.prisma.shift.create({
      data: {
        tenantId,
        memberId:       data.memberId,
        scheduledStart: new Date(data.scheduledStart),
        scheduledEnd:   new Date(data.scheduledEnd),
        notes:          data.notes ?? null,
      },
    });
  }

  async update(tenantId: string, shiftId: string, data: any) {
    const shift = await this.prisma.shift.findFirst({
      where: { id: shiftId, tenantId },
    });
    if (!shift) throw new NotFoundException('Shift not found');

    return this.prisma.shift.update({
      where: { id: shiftId },
      data: {
        ...data,
        ...(data.scheduledStart && { scheduledStart: new Date(data.scheduledStart) }),
        ...(data.scheduledEnd   && { scheduledEnd:   new Date(data.scheduledEnd) }),
      },
    });
  }

  async delete(tenantId: string, shiftId: string) {
    const shift = await this.prisma.shift.findFirst({
      where: { id: shiftId, tenantId },
    });
    if (!shift) throw new NotFoundException('Shift not found');
    if (shift.clockedInAt) {
      throw new BadRequestException('Cannot delete a shift that has already started');
    }

    await this.prisma.shift.delete({ where: { id: shiftId } });
    return { message: 'Shift deleted' };
  }

  async clockIn(tenantId: string, shiftId: string) {
    const shift = await this.prisma.shift.findFirst({
      where: { id: shiftId, tenantId },
    });
    if (!shift)            throw new NotFoundException('Shift not found');
    if (shift.clockedInAt) throw new BadRequestException('Already clocked in');

    return this.prisma.shift.update({
      where: { id: shiftId },
      data:  { clockedInAt: new Date(), status: 'CLOCKED_IN' as any },
    });
  }

  async clockOut(tenantId: string, shiftId: string, breakMinutes = 0) {
    const shift = await this.prisma.shift.findFirst({
      where: { id: shiftId, tenantId },
    });
    if (!shift)             throw new NotFoundException('Shift not found');
    if (!shift.clockedInAt) throw new BadRequestException('Not clocked in');
    if (shift.clockedOutAt) throw new BadRequestException('Already clocked out');

    return this.prisma.shift.update({
      where: { id: shiftId },
      data:  {
        clockedOutAt: new Date(),
        breakMinutes,
        status: 'CLOCKED_OUT' as any,
      },
    });
  }
}