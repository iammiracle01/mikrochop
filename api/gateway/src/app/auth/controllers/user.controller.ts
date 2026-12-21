import {
  AUTH_SERVICE,
  AUTH_PATTERNS,
  AUTH_ERROR_MESSAGES,
  AUTH_SUCCESS_MESSAGES,
} from '@mikrochop/shared';

import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
} from '@nestjs/common';

import { ClientProxy }                      from '@nestjs/microservices';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  UpdateProfileDto,
  CreateAddressDto,
  UpdateAddressDto,
  ChangePasswordDto,
  UpdateAvatarDto,
  AddFavoriteDto,
  AddPaymentMethodDto,
  UpdatePaymentMethodDto,
  UpdateNotifPrefDto,
} from '../../../lib/dto';

import { Query } from '@nestjs/common';

import { CurrentUser } from '../../../lib/decorators/current-user.decorator';
import { rpc }         from '../../../lib/helpers/rpc-helper';

function toError(result: { code: string; error: string }): never {
  const message = AUTH_ERROR_MESSAGES[
    result.code as keyof typeof AUTH_ERROR_MESSAGES
  ] ?? result.error;
  throw new BadRequestException(message);
}

@ApiTags('User')
@Controller('user')
@ApiBearerAuth('access-token')
export class UserController {
  constructor(
    @Inject(AUTH_SERVICE) private readonly authClient: ClientProxy,
  ) {}

  // ─── Profile ─────────────────────────────────────────────────────────────────

  @Get('profile')
  @ApiOperation({ summary: 'Get current user profile' })
  async getProfile(@CurrentUser('id') userId: string) {
    const result = await rpc(
      this.authClient, AUTH_PATTERNS.GET_ME, { userId },
    );
    if (!result) throw new BadRequestException('User not found');
    return result;
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Update profile' })
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.UPDATE_PROFILE,
      { userId, data: dto },
    );

    if (result.status === 'ERROR') toError(result);

    return {
      message: AUTH_SUCCESS_MESSAGES.PROFILE_UPDATED,
      user:    result.data.user,
    };
  }

  @Patch('avatar')
  @ApiOperation({ summary: 'Update avatar' })
  async updateAvatar(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateAvatarDto,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.UPDATE_AVATAR,
      { userId, data: dto },
    );

    if (result.status === 'ERROR') toError(result);

    return {
      message: AUTH_SUCCESS_MESSAGES.AVATAR_UPDATED,
      user:    result.data.user,
    };
  }

  // ─── Password ────────────────────────────────────────────────────────────────

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Change password' })
  async changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.CHANGE_PASSWORD,
      { userId, data: dto },
    );

    if (result.status === 'ERROR') toError(result);

    return { message: AUTH_SUCCESS_MESSAGES.PASSWORD_CHANGED };
  }

  // ─── Addresses ───────────────────────────────────────────────────────────────

  @Get('addresses')
  @ApiOperation({ summary: 'List addresses' })
  async listAddresses(@CurrentUser('id') userId: string) {
    const result = await rpc(
      this.authClient, AUTH_PATTERNS.ADDRESS_LIST, { userId },
    );
    // Always SUCCESS from service, but shape is consistent
    return result.data;
  }

  @Post('addresses')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add address' })
  async addAddress(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateAddressDto,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.ADDRESS_ADD,
      { userId, data: dto },
    );

    if (result.status === 'ERROR') toError(result);

    return {
      message:  AUTH_SUCCESS_MESSAGES.ADDRESS_ADDED,
      address:  result.data.address,
    };
  }

  @Patch('addresses/:addressId')
  @ApiOperation({ summary: 'Update address' })
  async updateAddress(
    @CurrentUser('id') userId: string,
    @Param('addressId') addressId: string,
    @Body() dto: UpdateAddressDto,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.ADDRESS_UPDATE,
      { userId, addressId, data: dto },
    );

    if (result.status === 'ERROR') toError(result);

    return {
      message:  AUTH_SUCCESS_MESSAGES.ADDRESS_UPDATED,
      address:  result.data.address,
    };
  }

  @Delete('addresses/:addressId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete address' })
  async deleteAddress(
    @CurrentUser('id') userId: string,
    @Param('addressId') addressId: string,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.ADDRESS_DELETE,
      { userId, addressId },
    );

    if (result.status === 'ERROR') toError(result);

    return { message: AUTH_SUCCESS_MESSAGES.ADDRESS_DELETED };
  }

  // ─── Sessions ────────────────────────────────────────────────────────────────

  @Get('sessions')
  @ApiOperation({ summary: 'List active sessions' })
  async listSessions(@CurrentUser('id') userId: string) {
    const result = await rpc(
      this.authClient, AUTH_PATTERNS.SESSION_LIST, { userId },
    );
    return result.data;
  }

  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke a session' })
  async revokeSession(
    @CurrentUser('id') userId: string,
    @Param('sessionId') sessionId: string,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.SESSION_REVOKE,
      { userId, sessionId },
    );

    if (result.status === 'ERROR') toError(result);

    return { message: AUTH_SUCCESS_MESSAGES.SESSION_REVOKED };
  }

  // ─── Favorites ───────────────────────────────────────────────────────────────

  @Get('favorites')
  @ApiOperation({ summary: 'List saved places and dishes' })
  async listFavorites(
    @CurrentUser('id') userId: string,
    @Query('type') type?: 'PLACE' | 'DISH',
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.FAVORITE_LIST,
      { userId, type },
    );
    return result.data;
  }

  @Post('favorites')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a place or dish to favorites' })
  async addFavorite(
    @CurrentUser('id') userId: string,
    @Body() dto: AddFavoriteDto,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.FAVORITE_ADD,
      { userId, data: dto },
    );

    if (result.status === 'ERROR') toError(result);

    return {
      message:  AUTH_SUCCESS_MESSAGES.FAVORITE_ADDED,
      favorite: result.data.favorite,
    };
  }

  @Delete('favorites/:favoriteId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a favorite by id' })
  async removeFavorite(
    @CurrentUser('id') userId: string,
    @Param('favoriteId') favoriteId: string,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.FAVORITE_REMOVE,
      { userId, favoriteId },
    );

    if (result.status === 'ERROR') toError(result);

    return { message: AUTH_SUCCESS_MESSAGES.FAVORITE_REMOVED };
  }

  @Delete('favorites/by-target')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a favorite by tenantId or productId' })
  async removeFavoriteByTarget(
    @CurrentUser('id') userId: string,
    @Query('tenantId')  tenantId?: string,
    @Query('productId') productId?: string,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.FAVORITE_REMOVE,
      { userId, tenantId, productId },
    );

    if (result.status === 'ERROR') toError(result);

    return { message: AUTH_SUCCESS_MESSAGES.FAVORITE_REMOVED };
  }

  // ─── Payment methods ─────────────────────────────────────────────────────────

  @Get('payment-methods')
  @ApiOperation({ summary: 'List saved payment methods' })
  async listPaymentMethods(@CurrentUser('id') userId: string) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.PAYMENT_METHOD_LIST,
      { userId },
    );
    return result.data;
  }

  @Post('payment-methods')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Save a tokenized payment method' })
  async addPaymentMethod(
    @CurrentUser('id') userId: string,
    @Body() dto: AddPaymentMethodDto,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.PAYMENT_METHOD_ADD,
      { userId, data: dto },
    );

    if (result.status === 'ERROR') toError(result);

    return {
      message:       AUTH_SUCCESS_MESSAGES.PAYMENT_METHOD_ADDED,
      paymentMethod: result.data.paymentMethod,
    };
  }

  @Patch('payment-methods/:paymentMethodId')
  @ApiOperation({ summary: 'Update a saved payment method' })
  async updatePaymentMethod(
    @CurrentUser('id') userId: string,
    @Param('paymentMethodId') paymentMethodId: string,
    @Body() dto: UpdatePaymentMethodDto,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.PAYMENT_METHOD_UPDATE,
      { userId, paymentMethodId, data: dto },
    );

    if (result.status === 'ERROR') toError(result);

    return {
      message:       AUTH_SUCCESS_MESSAGES.PAYMENT_METHOD_UPDATED,
      paymentMethod: result.data.paymentMethod,
    };
  }

  @Patch('payment-methods/:paymentMethodId/default')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark a payment method as default' })
  async setDefaultPaymentMethod(
    @CurrentUser('id') userId: string,
    @Param('paymentMethodId') paymentMethodId: string,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.PAYMENT_METHOD_SET_DEFAULT,
      { userId, paymentMethodId },
    );

    if (result.status === 'ERROR') toError(result);

    return {
      message:       AUTH_SUCCESS_MESSAGES.PAYMENT_METHOD_DEFAULTED,
      paymentMethod: result.data.paymentMethod,
    };
  }

  @Delete('payment-methods/:paymentMethodId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a saved payment method' })
  async deletePaymentMethod(
    @CurrentUser('id') userId: string,
    @Param('paymentMethodId') paymentMethodId: string,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.PAYMENT_METHOD_DELETE,
      { userId, paymentMethodId },
    );

    if (result.status === 'ERROR') toError(result);

    return { message: AUTH_SUCCESS_MESSAGES.PAYMENT_METHOD_DELETED };
  }

  // ─── Notification preferences ────────────────────────────────────────────────

  @Get('notification-preferences')
  @ApiOperation({ summary: 'Get notification preferences (lazy-created with defaults)' })
  async getNotifPref(@CurrentUser('id') userId: string) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.NOTIF_PREF_GET,
      { userId },
    );
    return result.data;
  }

  @Patch('notification-preferences')
  @ApiOperation({ summary: 'Update notification preferences' })
  async updateNotifPref(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateNotifPrefDto,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.NOTIF_PREF_UPDATE,
      { userId, data: dto },
    );

    if (result.status === 'ERROR') toError(result);

    return {
      message:     AUTH_SUCCESS_MESSAGES.NOTIF_PREF_UPDATED,
      preferences: result.data,
    };
  }
}