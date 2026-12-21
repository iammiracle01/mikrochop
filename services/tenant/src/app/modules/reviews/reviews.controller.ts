import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TENANT_PATTERNS } from '@mikrochop/shared';
import { ReviewsService }  from './reviews.service';

@Controller()
export class ReviewsController {
  constructor(private readonly svc: ReviewsService) {}

  @MessagePattern(TENANT_PATTERNS.REVIEW_LIST)
  list(@Payload() d: { tenantId: string; query?: any }) {
    return this.svc.list(d.tenantId, d.query);
  }

  @MessagePattern(TENANT_PATTERNS.REVIEW_GET)
  get(@Payload() d: { tenantId: string; reviewId: string }) {
    return this.svc.get(d.tenantId, d.reviewId);
  }

  @MessagePattern(TENANT_PATTERNS.REVIEW_CREATE)
  create(@Payload() d: { tenantId: string; data: any }) {
    return this.svc.create(d.tenantId, d.data);
  }

  @MessagePattern(TENANT_PATTERNS.REVIEW_REPLY)
  reply(@Payload() d: {
    tenantId: string; reviewId: string;
    reply: string; repliedByMemberId?: string;
  }) {
    return this.svc.reply(d.tenantId, d.reviewId, d.reply, d.repliedByMemberId);
  }

  @MessagePattern(TENANT_PATTERNS.REVIEW_TOGGLE_VISIBILITY)
  toggleVisibility(@Payload() d: {
    tenantId: string; reviewId: string; isVisible: boolean;
  }) {
    return this.svc.toggleVisibility(d.tenantId, d.reviewId, d.isVisible);
  }

  @MessagePattern(TENANT_PATTERNS.REVIEW_REPORT)
  report(@Payload() d: {
    tenantId: string; reviewId: string; reason?: string; reportedBy: string;
  }) {
    return this.svc.report(d.tenantId, d.reviewId, d.reason, d.reportedBy);
  }
}