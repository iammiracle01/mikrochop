import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService }    from '@nestjs/config';
import { PrismaService }    from '@mikrochop/database';
import { randomBytes }      from 'crypto';
import * as nodemailer      from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { recordActivity }   from '../../common/activity';

@Injectable()
export class StaffService {
  private readonly logger = new Logger(StaffService.name);
  private readonly mailer:  Transporter | null;
  private readonly mailFrom: string;
  private readonly appUrl:   string;

  constructor(
    private readonly prisma:  PrismaService,
    private readonly config:  ConfigService,
  ) {
    const gmailUser = this.config.get<string>('GMAIL_USER');
    const gmailPass = this.config.get<string>('GMAIL_APP_PASSWORD');

    if (gmailUser && gmailPass) {
      this.mailer = nodemailer.createTransport({
        host:               'smtp.gmail.com',
        port:               587,
        secure:             false,
        auth:               { user: gmailUser, pass: gmailPass.replace(/\s+/g, '') },
        connectionTimeout:  5_000,
        greetingTimeout:    5_000,
        socketTimeout:      10_000,
      });
    } else {
      this.mailer = null;
    }

    this.mailFrom = gmailUser ?? this.config.get<string>('MAIL_FROM', 'noreply@mikrochop.com');
    this.appUrl   = this.config.get<string>('BUSINESS_URL', 'http://localhost:3001');
  }

  async list(tenantId: string, query?: {
    role?: string; status?: string; search?: string;
  }) {
    const where: any = { tenantId };

    if (query?.role)   where.role   = query.role;
    if (query?.status) where.status = query.status;

    if (query?.search) {
      where.user = {
        OR: [
          { firstName: { contains: query.search, mode: 'insensitive' } },
          { lastName:  { contains: query.search, mode: 'insensitive' } },
          { email:     { contains: query.search, mode: 'insensitive' } },
        ],
      };
    }

    return this.prisma.tenantMember.findMany({
      where,
      include: {
        user: {
          select: {
            id: true, firstName: true, lastName: true,
            email: true, phone: true, avatar: true,
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });
  }

  async get(tenantId: string, memberId: string) {
    const member = await this.prisma.tenantMember.findFirst({
      where:   { id: memberId, tenantId },
      include: {
        user: {
          select: {
            id: true, firstName: true, lastName: true,
            email: true, phone: true, avatar: true,
          },
        },
        shifts: {
          orderBy: { scheduledStart: 'desc' },
          take:    5,
        },
      },
    });
    if (!member) throw new NotFoundException('Staff member not found');
    return member;
  }

  async createMember(tenantId: string, data: {
    userId:    string;
    role?:     string;
    position?: string;
  }, actorId?: string) {
    const existing = await this.prisma.tenantMember.findFirst({
      where: { tenantId, userId: data.userId },
    });
    if (existing) {
      throw new ConflictException('This person is already a team member');
    }

    const member = await this.prisma.tenantMember.create({
      data: {
        tenantId,
        userId:   data.userId,
        role:     (data.role as any) ?? 'STAFF',
        position: data.position ?? null,
      },
      include: {
        user: {
          select: {
            id: true, firstName: true, lastName: true,
            email: true, phone: true, avatar: true,
          },
        },
      },
    });

    this.logger.log(`Member created: ${data.userId} → tenant ${tenantId}`);
    await recordActivity(this.prisma, {
      tenantId, userId: actorId, action: 'CREATE', entity: 'Member', entityId: member.id,
      label: `${member.user?.firstName ?? ''} ${member.user?.lastName ?? ''}`.trim() || member.user?.email || 'Teammate',
      meta: { role: member.role },
    });
    return member;
  }

  async update(tenantId: string, memberId: string, data: {
    role?:       string;
    position?:   string;
    status?:     string;
    hourlyRate?: number;
    notes?:      string;
    hireDate?:   string;
  }) {
    const member = await this.prisma.tenantMember.findFirst({
      where: { id: memberId, tenantId },
    });
    if (!member) throw new NotFoundException('Staff member not found');

    // Build update payload with explicit enum casts
    const updateData: any = {};

    if (data.role       !== undefined) updateData.role       = data.role as any;
    if (data.position   !== undefined) updateData.position   = data.position;
    if (data.status     !== undefined) updateData.status     = data.status as any;
    if (data.hourlyRate !== undefined) updateData.hourlyRate = data.hourlyRate;
    if (data.notes      !== undefined) updateData.notes      = data.notes;
    if (data.hireDate   !== undefined) updateData.hireDate   = new Date(data.hireDate);

    return this.prisma.tenantMember.update({
      where: { id: memberId },
      data:  updateData,
    });
  }

  async remove(tenantId: string, memberId: string, actorId?: string) {
    const member = await this.prisma.tenantMember.findFirst({
      where: { id: memberId, tenantId },
      include: { user: { select: { firstName: true, lastName: true, email: true } } },
    });
    if (!member) throw new NotFoundException('Staff member not found');

    // Prevent removing the owner
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (tenant?.ownerId === member.userId) {
      throw new BadRequestException('Cannot remove the tenant owner');
    }

    await this.prisma.tenantMember.delete({ where: { id: memberId } });
    this.logger.log(`Member removed: ${memberId} from ${tenantId}`);
    await recordActivity(this.prisma, {
      tenantId, userId: actorId, action: 'DELETE', entity: 'Member', entityId: memberId,
      label: `${member.user?.firstName ?? ''} ${member.user?.lastName ?? ''}`.trim() || member.user?.email || 'Teammate',
    });
    return { message: 'Staff member removed' };
  }

  async listInvites(tenantId: string) {
    return this.prisma.tenantInvite.findMany({
      where:   { tenantId, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
    });
  }

  async sendInvite(
    tenantId:          string,
    data:              { email: string; role?: string; position?: string },
    invitedByMemberId?: string,
  ) {
    // Check for existing active invite
    const existing = await this.prisma.tenantInvite.findFirst({
      where: { tenantId, email: data.email, status: 'PENDING' },
    });
    if (existing) {
      throw new ConflictException('Active invite already exists for this email');
    }

    // Check not already a member
    const alreadyMember = await this.prisma.tenantMember.findFirst({
      where: { tenantId, user: { email: data.email } },
    });
    if (alreadyMember) {
      throw new ConflictException('User is already a staff member');
    }

    const token     = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Upsert: a previous REVOKED/EXPIRED invite may already occupy the unique
    // (tenantId, email) slot. Refresh it in place instead of creating a duplicate.
    const invite = await this.prisma.tenantInvite.upsert({
      where:  { tenantId_email: { tenantId, email: data.email } },
      create: {
        tenantId,
        email:             data.email,
        role:              (data.role as any) ?? 'STAFF',
        position:          data.position ?? null,
        token,
        expiresAt,
        invitedByMemberId: invitedByMemberId ?? null,
      },
      update: {
        role:              (data.role as any) ?? 'STAFF',
        position:          data.position ?? null,
        token,
        expiresAt,
        status:            'PENDING' as any,
        acceptedAt:        null,
        invitedByMemberId: invitedByMemberId ?? null,
      },
    });

    this.logger.log(`Invite created: ${data.email} to tenant ${tenantId}`);

    // Resolve tenant name for the email
    const tenant = await this.prisma.tenant.findUnique({
      where:  { id: tenantId },
      select: { name: true },
    });

    const inviteLink = `${this.appUrl}/invite?token=${token}`;

    // Fire-and-forget — invite is already persisted; don't block response on SMTP
    if (this.mailer) {
      this.mailer.sendMail({
        from:    `Mikrochop <${this.mailFrom}>`,
        to:      data.email,
        subject: `You're invited to join ${tenant?.name ?? 'a team'} on Mikrochop`,
        html:    inviteEmailHtml({
          tenantName:  tenant?.name ?? 'the team',
          role:        data.role ?? 'Staff',
          inviteLink,
        }),
      })
        .then(() => this.logger.log(`Invite email sent to ${data.email}`))
        .catch((err: Error) => this.logger.error(`Failed to send invite email to ${data.email}: ${err}`));
    } else {
      this.logger.warn(`[DEV] No mail configured. Invite link for ${data.email}: ${inviteLink}`);
    }

    return { message: 'Invite sent', invite };
  }

  async getInviteByToken(token: string) {
    const invite = await this.prisma.tenantInvite.findUnique({
      where:  { token },
      select: {
        id:        true,
        email:     true,
        role:      true,
        position:  true,
        status:    true,
        expiresAt: true,
        tenant:    { select: { id: true, name: true, businessType: true, logo: true } },
      },
    });
    if (!invite) throw new NotFoundException('Invite not found');
    return invite;
  }

  async acceptInvite(token: string, userId: string) {
    const invite = await this.prisma.tenantInvite.findUnique({
      where: { token },
    });

    if (!invite)                       throw new NotFoundException('Invite not found');
    if (invite.status !== 'PENDING')   throw new BadRequestException('Invite is no longer valid');
    if (invite.expiresAt < new Date()) throw new BadRequestException('Invite has expired');

    const existing = await this.prisma.tenantMember.findFirst({
      where: { tenantId: invite.tenantId, userId },
    });
    if (existing) throw new ConflictException('Already a member of this tenant');

    const [member] = await this.prisma.$transaction([
      this.prisma.tenantMember.create({
        data: {
          tenantId: invite.tenantId,
          userId,
          role:     invite.role,
          position: invite.position ?? null,
        },
      }),
      this.prisma.tenantInvite.update({
        where: { id: invite.id },
        data:  { status: 'ACCEPTED', acceptedAt: new Date() },
      }),
    ]);

    this.logger.log(`Invite accepted: ${invite.email} joined ${invite.tenantId}`);
    return member;
  }

  async revokeInvite(tenantId: string, inviteId: string) {
    const invite = await this.prisma.tenantInvite.findFirst({
      where: { id: inviteId, tenantId },
    });
    if (!invite) throw new NotFoundException('Invite not found');

    return this.prisma.tenantInvite.update({
      where: { id: inviteId },
      data:  { status: 'REVOKED' as any },
    });
  }

  async getByUser(tenantId: string, userId: string) {
  return this.prisma.tenantMember.findFirst({
    where: { tenantId, userId },
    select: {
      id:        true,
      role:      true,
      status:    true,
      position:  true,
    },
  });
  }
}

function inviteEmailHtml({ tenantName, role, inviteLink }: {
  tenantName: string;
  role:       string;
  inviteLink: string;
}): string {
  return `<!DOCTYPE html>
<html>
<head></head>
<body style="background-color:#f6f9fc;font-family:Arial,sans-serif;margin:0;padding:0;">
  <div style="max-width:600px;margin:40px auto;padding:20px;">
    <div style="background:#ffffff;border-radius:12px;padding:40px 48px;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
      <h1 style="font-size:22px;font-weight:800;color:#111;margin:0 0 8px;">You're invited!</h1>
      <p style="font-size:15px;color:#555;line-height:1.6;margin:0 0 24px;">
        You've been invited to join <strong>${tenantName}</strong> on Mikrochop as a <strong>${role}</strong>.
        Click the button below to accept your invitation and set up your account.
      </p>
      <a href="${inviteLink}"
         style="display:inline-block;background-color:#e07b39;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 28px;border-radius:100px;">
        Accept Invitation
      </a>
      <p style="font-size:12px;color:#999;margin:24px 0 0;line-height:1.6;">
        This invitation expires in 7 days. If you weren't expecting this, you can safely ignore this email.
        <br/>Or copy this link: <a href="${inviteLink}" style="color:#e07b39;">${inviteLink}</a>
      </p>
    </div>
  </div>
</body>
</html>`;
}