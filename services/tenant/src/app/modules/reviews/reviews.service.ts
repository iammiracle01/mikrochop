import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '@mikrochop/database';
import { TenantService } from '../tenant/tenant.service';
import { notifyTenant } from '../../common/notify';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma:        PrismaService,
    private readonly tenantService: TenantService,
  ) {}

  async list(tenantIdOrSlug: string, query?: {
    page?: string; limit?: string; rating?: number; isVisible?: boolean;
  }) {
    
    const tenantId = await this.tenantService.resolveTenantId(tenantIdOrSlug);

    const page  = Number(query?.page  ?? 1);
    const limit = Number(query?.limit ?? 20);
    const skip  = (page - 1) * limit;
    const where: any = { tenantId };

    if (query?.rating    !== undefined) where.rating    = query.rating;
    if (query?.isVisible !== undefined) where.isVisible = query.isVisible;

    const [data, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take:    limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { id: true, fullName: true } },
          order:    { select: { id: true, orderNumber: true } },
          images:   { select: { id: true, url: true } },
        },
      }),
      this.prisma.review.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext:    skip + data.length < total,
        hasPrev:    page > 1,
      },
    };
  }

  async get(tenantId: string, reviewId: string) {
    const review = await this.prisma.review.findFirst({
      where:   { id: reviewId, tenantId },
      include: {
        customer: true,
        order:    { select: { id: true, orderNumber: true, createdAt: true } },
        images:   true,
      },
    });
    if (!review) throw new NotFoundException('Review not found');
    return review;
  }

  async create(tenantId: string, data: {
    orderId:        string;
    userId?:        string;
    rating:         number;
    foodRating?:    number;
    serviceRating?: number;
    ambienceRating?: number;
    comment?:       string;
  }) {
    // One review per order
    const existingReview = await this.prisma.review.findUnique({
      where: { orderId: data.orderId },
    });
    if (existingReview) {
      throw new ConflictException('A review already exists for this order');
    }

    const order = await this.prisma.order.findFirst({
      where: { id: data.orderId, tenantId, status: 'COMPLETED' },
    });
    if (!order) {
      throw new NotFoundException('Order not found or not yet completed');
    }

    const review = await this.prisma.review.create({
      data: {
        orderId:        data.orderId,
        tenantId,
        customerId:     order.customerId ?? null,
        userId:         data.userId      ?? null,
        rating:         data.rating,
        foodRating:     data.foodRating     ?? null,
        serviceRating:  data.serviceRating  ?? null,
        ambienceRating: data.ambienceRating ?? null,
        comment:        data.comment        ?? null,
      },
    });

    // Recompute tenant average rating
    await this.recomputeRating(tenantId);

    notifyTenant(this.prisma, tenantId, {
      type: 'REVIEW',
      title: 'New review',
      message: `${data.rating}★${data.comment ? ` · “${data.comment.slice(0, 60)}”` : ''}`,
      data: { reviewId: review.id, orderId: data.orderId },
    });

    return review;
  }

  async reply(
    tenantId:          string,
    reviewId:          string,
    reply:             string,
    repliedByMemberId?: string,
  ) {
    const review = await this.prisma.review.findFirst({
      where: { id: reviewId, tenantId },
    });
    if (!review) throw new NotFoundException('Review not found');

    return this.prisma.review.update({
      where: { id: reviewId },
      data:  {
        reply,
        repliedAt:         new Date(),
        repliedByMemberId: repliedByMemberId ?? null,
      },
    });
  }

  async toggleVisibility(tenantId: string, reviewId: string, isVisible: boolean) {
    const review = await this.prisma.review.findFirst({
      where: { id: reviewId, tenantId },
    });
    if (!review) throw new NotFoundException('Review not found');

    const updated = await this.prisma.review.update({
      where: { id: reviewId },
      data:  { isVisible },
    });

    await this.recomputeRating(tenantId);
    return updated;
  }

  async report(
    tenantId:   string,
    reviewId:   string,
    reason?:    string,
    reportedBy?: string,
  ) {
    const review = await this.prisma.review.findFirst({
      where: { id: reviewId, tenantId },
    });
    if (!review) throw new NotFoundException('Review not found');

    return this.prisma.review.update({
      where: { id: reviewId },
      data:  { reportCount: { increment: 1 } },
    });
  }

  private async recomputeRating(tenantId: string) {
    const agg = await this.prisma.review.aggregate({
      where:  { tenantId, isVisible: true },
      _avg:   { rating: true },
      _count: { rating: true },
    });

    await this.prisma.tenant.update({
      where: { id: tenantId },
      data:  {
        avgRating:    agg._avg.rating    ?? 0,
        totalReviews: agg._count.rating ?? 0,
      },
    });
  }
}