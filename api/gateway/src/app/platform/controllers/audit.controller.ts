// gateway/src/app/controllers/platform/audit.controller.ts

import {
  Controller, Get, Param, Query, Inject, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { PLATFORM_SERVICE, PLATFORM_PATTERNS } from '@mikrochop/shared';
import { ApiOperation, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ListAuditQueryDto }  from '../../../lib/dto/query';
import { PlatformGuard, AdminRoles } from '../../../lib/guards/platform.guard';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Platform — Audit Logs')
@ApiBearerAuth('access-token')
@UseGuards(PlatformGuard)
@AdminRoles('SUPER_ADMIN')
@Controller('platform/audit')
export class PlatformAuditController {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List audit logs' })
  async list(@Query() query: ListAuditQueryDto) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.AUDIT_LIST, query);

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get(':auditId')
  @ApiOperation({ summary: 'Get audit log detail' })
  async get(@Param('auditId') auditId: string) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.AUDIT_GET, { auditId });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Audit log not found');
    }

    return result;
  }
}