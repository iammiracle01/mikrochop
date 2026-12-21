// apps/media-service/src/app.controller.ts
import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  MEDIA_PATTERNS,
  type GetUploadUrlInput,
  type ConfirmUploadInput,
  type ListMediaQueryInput,
} from '@mikrochop/shared';
import { AppService } from './app.service';

// ─── Payload shapes ────────────────────────────────────────────────────────────
// These mirror what the gateway sends over the message bus.

interface GetUploadUrlPayload {
  userId?: string;
  data: GetUploadUrlInput;
}

interface ConfirmUploadPayload {
  userId?: string;
  data: ConfirmUploadInput;
}

interface UploadDirectPayload {
  userId?: string;
  data: {
    fileBase64: string;
    fileName:   string;
    mimeType:   string;
    size:       number;
    entityType?: string;
    entityId?:   string;
    pendingEntityId?: string;
    tenantId?:   string;
    purpose?:    string;
    alt?:        string;
    sortOrder?:  number;
  };
}

interface ListPayload {
  userId?: string;
  query: ListMediaQueryInput;
}

interface DeletePayload {
  userId?: string;
  fileId?: string;
}

interface LinkEntityPayload {
  userId?: string;
  data: {
    fileIds:    string[];
    entityType: string;
    entityId:   string;
  };
}

// ──────────────────────────────────────────────────────────────────────────────

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @MessagePattern(MEDIA_PATTERNS.GET_UPLOAD_URL)
  getUploadUrl(@Payload() payload: GetUploadUrlPayload) {
    return this.appService.getUploadUrl(payload.userId, payload.data);
  }

  @MessagePattern(MEDIA_PATTERNS.CONFIRM_UPLOAD)
  confirmUpload(@Payload() payload: ConfirmUploadPayload) {
    return this.appService.confirmUpload(payload.userId, payload.data);
  }

  @MessagePattern(MEDIA_PATTERNS.UPLOAD_DIRECT)
  uploadDirect(@Payload() payload: UploadDirectPayload) {
    return this.appService.uploadDirect(payload.userId, payload.data);
  }

  @MessagePattern(MEDIA_PATTERNS.LIST)
  list(@Payload() payload: ListPayload) {
    return this.appService.list(payload.userId, payload.query ?? {});
  }

  @MessagePattern(MEDIA_PATTERNS.DELETE)
  delete(@Payload() payload: DeletePayload) {
    return this.appService.delete(payload.userId, payload.fileId);
  }

  @MessagePattern(MEDIA_PATTERNS.LINK_ENTITY)
  linkEntity(@Payload() payload: LinkEntityPayload) {
    return this.appService.linkToEntity(payload.userId, payload.data);
  }

  @MessagePattern(MEDIA_PATTERNS.HEALTH)
  health() {
    return this.appService.health();
  }
}