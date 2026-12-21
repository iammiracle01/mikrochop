// onboarding.controller.ts

import {
  Controller, Post, Get,
  Body, Query, Inject, HttpCode, HttpStatus, UseGuards,
  BadRequestException, ConflictException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiOperation, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../lib/guards/jwt-auth.guard';
import { Public }       from '../../../lib/decorators/public.decorator';
import { CurrentUser }  from '../../../lib/decorators/current-user.decorator';
import { CreateTenantDto } from '../../../lib/dto';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Onboarding')
@Controller('tenants')
export class TenantOnboardingController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get('check-slug')
  @Public()
  @ApiOperation({ summary: 'Check if a tenant slug is available' })
  async checkSlug(@Query('slug') slug: string) {
    const result = await rpc(
      this.client,
      TENANT_PATTERNS.TENANT_INTERNAL_FIND_BY_SLUG,
      { slug, checkOnly: true },
    );

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result; // { available: boolean }
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create a new tenant (onboarding)' })
  async createTenant(
    @Body() dto: CreateTenantDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(
      this.client,
      TENANT_PATTERNS.TENANT_INTERNAL_CREATE,
      { ownerId: userId, data: dto },
    );

    if (result.status === 'ERROR') {
      // Slug taken is a conflict, not a bad request
      if (result.error?.toLowerCase().includes('slug')) {
        throw new ConflictException(result.error);
      }
      throw new BadRequestException(result.error);
    }

    return { message: `${result.name} is ready!`, tenant: result };
  }
}