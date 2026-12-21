// apps/api-gateway/src/modules/media/media.controller.ts
import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  Inject,
  HttpCode,
  HttpStatus,
  BadRequestException,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { MEDIA_PATTERNS, MEDIA_SERVICE } from '@mikrochop/shared';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../lib/decorators/current-user.decorator';
import { rpc } from '../../../lib/helpers/rpc-helper';
import { GetUploadUrlDto, ConfirmUploadDto, LinkMediaDto } from '../../../lib/dto';
import { ListMediaQueryDto } from '../../../lib/dto/util';
import { JwtAuthGuard } from '../../../lib/guards/jwt-auth.guard';


@ApiTags('Media')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)  
@Controller('media')
export class MediaController {
  constructor(
    @Inject(MEDIA_SERVICE)
    private readonly client: ClientProxy,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List uploaded images for current user or entity' })
  async list(
    @CurrentUser('id') userId: string,
    @Query() query: ListMediaQueryDto,
  ) {
    const result = await rpc(this.client, MEDIA_PATTERNS.LIST, {
      userId,
      query,
    });

    if (result?.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Post('upload-url')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Get ImageKit direct browser upload auth' })
  async getUploadUrl(
    @Body() body: GetUploadUrlDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, MEDIA_PATTERNS.GET_UPLOAD_URL, {
      userId,
      data: body,
    });

    if (result?.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return result;
  }

  @Post('upload')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Upload an image through the gateway (server-side to ImageKit)',
    description:
      'Fallback for clients that cannot reach ImageKit directly from the browser. ' +
      'The base64 file is forwarded to the media service which uploads it server-side.',
  })
  async upload(
    @Body() body: {
      fileBase64?: string;
      fileName?:   string;
      mimeType?:   string;
      size?:       number;
      entityType?: string;
      entityId?:   string;
      pendingEntityId?: string;
      tenantId?:   string;
      purpose?:    string;
      alt?:        string;
      sortOrder?:  number;
    },
    @CurrentUser('id') userId: string,
  ) {
    if (!body?.fileBase64 || !body.fileName || !body.mimeType) {
      throw new BadRequestException('Missing file data');
    }

    const result = await rpc(
      this.client,
      MEDIA_PATTERNS.UPLOAD_DIRECT,
      {
        userId,
        data: {
          fileBase64: body.fileBase64,
          fileName:   body.fileName,
          mimeType:   body.mimeType,
          size:       body.size ?? 0,
          entityType: body.entityType,
          entityId:   body.entityId || undefined,
          pendingEntityId: body.pendingEntityId || undefined,
          tenantId:   body.tenantId || undefined,
          purpose:    body.purpose || undefined,
          alt:        body.alt || undefined,
          sortOrder:  body.sortOrder ?? 0,
        },
      },
      120_000, // server-side upload to ImageKit can be slow
    );

    if (!result || result.status === 'ERROR') {
      throw new BadRequestException(result?.error ?? 'Upload failed');
    }

    return {
      message: 'Upload confirmed',
      media: result.media ?? result.data ?? result,
    };
  }

  @Post('confirm')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Confirm ImageKit upload and save metadata' })
  async confirmUpload(
    @Body() body: ConfirmUploadDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, MEDIA_PATTERNS.CONFIRM_UPLOAD, {
      userId,
      data: body,
    });

    if (result?.status === 'ERROR') {
      throw new BadRequestException(result.error);
    }

    return {
      message: 'Upload confirmed',
      media: result.media ?? result.data ?? result,
    };
  }

  @Post('link')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Link previously-uploaded images to a newly-created entity',
    description:
      'Used after creating a resource (e.g. a product) when images were uploaded before the resource id existed. ' +
      'The media service verifies the caller owns / is a member of the target entity\'s tenant and that each image ' +
      'was uploaded by the same user.',
  })
  async link(
    @Body() body: LinkMediaDto,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, MEDIA_PATTERNS.LINK_ENTITY, {
      userId,
      data: body,
    });

    if (!result || result.status === 'ERROR') {
      throw new BadRequestException(result?.error ?? 'Failed to link images');
    }

    return result;
  }

  @Delete(':fileId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete an uploaded image' })
  async delete(
    @Param('fileId') fileId: string,
    @CurrentUser('id') userId: string,
  ) {
    const result = await rpc(this.client, MEDIA_PATTERNS.DELETE, {
      fileId,
      userId,
    });

    if (!result || result.status === 'ERROR') {
      throw new NotFoundException(result?.error ?? 'File not found');
    }

    return { message: 'File deleted' };
  }
}