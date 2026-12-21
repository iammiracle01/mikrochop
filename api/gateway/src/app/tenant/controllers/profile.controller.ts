import {
  Controller, Get, Patch,
  Body, Param, Query, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { Inject }       from '@nestjs/common';
import { TENANT_SERVICE, TENANT_PATTERNS } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard }  from '../../../lib/guards/jwt-auth.guard';
import { TenantGuard }   from '../../../lib/guards/tenant.guard';
import { TenantRolesGuard, TenantRoles } from '../../../lib/guards/tenant-roles.guard';
import {
  UpdateTenantProfileDto,
  UpdateTenantBrandingDto,
  UpdateTenantSettingsDto,
} from '../../../lib/dto';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Tenant — Profile')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tenants/:tenantId')
export class TenantProfileController {
  constructor(
    @Inject(TENANT_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get('bootstrap')
  @ApiOperation({ summary: 'Bootstrap dashboard — all critical data in one request' })
  async getBootstrap(@Param('tenantId') tenantId: string) {
    const result = await rpc(
      this.client,
      TENANT_PATTERNS.TENANT_GET_BOOTSTRAP,
      { tenantId },
    );

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Tenant not found');
    }

    return result;
  }

  @Get()
  @ApiOperation({ summary: 'Get tenant profile' })
  async getProfile(@Param('tenantId') tenantId: string) {
    const result = await rpc(
      this.client,
      TENANT_PATTERNS.TENANT_GET_PROFILE,
      { tenantId },
    );

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Tenant not found');
    }

    return result;
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Get tenant dashboard stats' })
  async getDashboard(@Param('tenantId') tenantId: string) {
    const result = await rpc(
      this.client,
      TENANT_PATTERNS.TENANT_GET_DASHBOARD,
      { tenantId },
    );

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Get('activity')
  @ApiOperation({ summary: 'Recent tenant activity feed' })
  async getActivity(
    @Param('tenantId') tenantId: string,
    @Query('limit') limit?: string,
  ) {
    const result = await rpc(
      this.client,
      TENANT_PATTERNS.TENANT_ACTIVITY_LIST,
      { tenantId, limit: limit ? Number(limit) : undefined },
    );
    if (result?.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }
    return result;
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Tenant analytics (timeseries + breakdowns)' })
  async getAnalytics(
    @Param('tenantId') tenantId: string,
    @Query('days')   days?:   string,
    @Query('period') period?: string,
  ) {
    // period shorthand: today=1, last7=7, week=7, last30=30, month=30, last90=90
    const periodMap: Record<string, number> = {
      today: 1, last7: 7, week: 7, last30: 30, month: 30, last90: 90,
    };
    const resolvedDays = period ? (periodMap[period] ?? 30) : (days ? Number(days) : 30);

    const result = await rpc(
      this.client,
      TENANT_PATTERNS.TENANT_ANALYTICS,
      { tenantId, days: resolvedDays },
    );
    if (result?.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }
    return result;
  }

  @Get('settings')
  @ApiOperation({ summary: 'Get tenant settings' })
  async getSettings(@Param('tenantId') tenantId: string) {
    const result = await rpc(
      this.client,
      TENANT_PATTERNS.TENANT_GET_SETTINGS,
      { tenantId },
    );

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'Tenant not found');
    }

    return result;
  }

  @Patch('profile')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Update tenant profile' })
  async updateProfile(
    @Param('tenantId') tenantId: string,
    @Body() dto: UpdateTenantProfileDto,
  ) {
    const result = await rpc(
      this.client,
      TENANT_PATTERNS.TENANT_UPDATE_PROFILE,
      { tenantId, data: dto },
    );

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Profile updated', tenant: result };
  }

  @Patch('branding')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Update tenant branding (logo, cover image)' })
  async updateBranding(
    @Param('tenantId') tenantId: string,
    @Body() dto: UpdateTenantBrandingDto,
  ) {
    const result = await rpc(
      this.client,
      TENANT_PATTERNS.TENANT_UPDATE_BRANDING,
      { tenantId, data: dto },
    );

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Branding updated', tenant: result };
  }

  @Patch('settings')
  @UseGuards(TenantRolesGuard)
  @TenantRoles('OWNER')
  @ApiOperation({ summary: 'Update tenant settings (currency, order types)' })
  async updateSettings(
    @Param('tenantId') tenantId: string,
    @Body() dto: UpdateTenantSettingsDto,
  ) {
    const result = await rpc(
      this.client,
      TENANT_PATTERNS.TENANT_UPDATE_SETTINGS,
      { tenantId, data: dto },
    );

    if (result.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return { message: 'Settings updated', settings: result };
  }
}