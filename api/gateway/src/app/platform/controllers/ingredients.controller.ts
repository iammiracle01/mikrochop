import {
  Controller, Get, Param, Query, Inject, UseGuards,
  BadRequestException, NotFoundException,
} from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import { PLATFORM_SERVICE, PLATFORM_PATTERNS } from '@mikrochop/shared';
import { ApiOperation, ApiQuery, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PlatformGuard } from '../../../lib/guards/platform.guard';
import { rpc } from '../../../lib/helpers/rpc-helper';

@ApiTags('Platform — Ingredients')
@ApiBearerAuth('access-token')
@UseGuards(PlatformGuard)
@Controller('platform/ingredients')
export class PlatformIngredientsController {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiQuery({ name: 'page',       required: false, type: Number })
  @ApiQuery({ name: 'limit',      required: false, type: Number })
  @ApiQuery({ name: 'search',     required: false, type: String })
  @ApiQuery({ name: 'tenantId',   required: false, type: String })
  @ApiQuery({ name: 'supplierId', required: false, type: String })
  @ApiOperation({ summary: 'List all ingredients across platform' })
  async listIngredients(@Query() query: any) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.INGREDIENT_LIST, query);
    if (result.status === 'ERROR') throw new BadRequestException(result.error);
    return result;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get ingredient detail' })
  async getIngredient(@Param('id') id: string) {
    const result = await rpc(this.client, PLATFORM_PATTERNS.INGREDIENT_GET, { ingredientId: id });
    if (result.status === 'ERROR') throw new NotFoundException(result.error);
    return result;
  }
}
