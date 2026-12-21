import { createZodDto } from "nestjs-zod";
import z from "zod";

export class RefundPaymentBodyDto extends createZodDto(
  z.object({
    amount: z.number().positive().optional(),
    reason: z.string().optional(),
  })
) {}

export class AssignTicketDto extends createZodDto(
  z.object({ assignedTo: z.string().min(1) })
) {}

export class UpdateTicketStatusDto extends createZodDto(
  z.object({
    status: z.enum(['OPEN', 'IN_PROGRESS', 'WAITING_ON_CUSTOMER', 'RESOLVED', 'CLOSED']),
  })
) {}

export class UpdateTicketPriorityDto extends createZodDto(
  z.object({
    priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']),
  })
) {}


export class SuspendTenantDto extends createZodDto(
  z.object({ reason: z.string().optional() })
) {}

export class UpdateTenantDto extends createZodDto(
  z.object({
    name:        z.string().min(1).max(100).optional(),
    email:       z.email().optional(),
    phone:       z.string().optional(),
    website:     z.url().optional(),
    city:        z.string().optional(),
    state:       z.string().optional(),
    country:     z.string().optional(),
    description: z.string().optional(),
  })
) {}

export class RejectExpenseDto extends createZodDto(
  z.object({ reason: z.string().optional() })
) {}

export class AssignInquiryDto extends createZodDto(
  z.object({ assignedTo: z.string().min(1) })
) {}

export class RespondInquiryDto extends createZodDto(
  z.object({ response: z.string().min(1) })
) {}

export class UpdateInquiryStatusDto extends createZodDto(
  z.object({ status: z.enum(['NEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']) })
) {}

export class UpdateTeamMemberDto extends createZodDto(
  z.object({
    adminRole: z.enum(['SUPER_ADMIN', 'SUPPORT', 'FINANCE', 'CONTENT']).optional(),
    title:     z.string().max(100).optional(),
    isActive:  z.boolean().optional(),
  })
) {}

export class UserActionDto extends createZodDto(
  z.object({ reason: z.string().optional() })
) {}


export class UpdateReceiptDto extends createZodDto(
  z.object({
    notes:  z.string().optional(),
    status: z.enum(['DRAFT', 'ISSUED', 'PAID', 'CANCELLED', 'REFUNDED']).optional(),
  })
) {}

export class GenerateReceiptDto extends createZodDto(
  z.object({ orderId: z.string().min(1) })
) {}

export class AcceptInviteDto extends createZodDto(
  z.object({ token: z.string().min(1) })
) {}

export class ToggleAvailabilityDto extends createZodDto(
  z.object({ isAvailable: z.boolean() })
) {}

export class ToggleFeaturedDto extends createZodDto(
  z.object({ isFeatured: z.boolean() })
) {}

export class StorefrontProductsQueryDto extends createZodDto(
  z.object({
    categoryId: z.string().optional(),
    search:     z.string().optional(),
    featured:   z.string().optional(),
  })
) {}

export class StorefrontReviewsQueryDto extends createZodDto(
  z.object({
    page:  z.string().optional(),
    limit: z.string().optional(),
  })
) {}

export class StorefrontSlotsQueryDto extends createZodDto(
  z.object({
    date:    z.string().optional(),
    tableId: z.string().optional(),
  })
) {}

export class ListMediaQueryDto extends createZodDto(
  z.object({
    entityType: z.enum(['USER', 'TENANT', 'PRODUCT', 'CATEGORY', 'REVIEW', 'INGREDIENT']).optional(),
    entityId:   z.string().optional(),
  })
) {}
