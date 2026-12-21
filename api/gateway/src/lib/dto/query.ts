import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

// ── Pagination base ────────────────────────────────────────────────────────────

const PaginationSchema = z.object({
  page:  z.string().optional(),
  limit: z.string().optional(),
});

// ── Platform ───────────────────────────────────────────────────────────────────

export class ListTenantsQueryDto extends createZodDto(
  PaginationSchema.extend({
    search: z.string().optional(),
    status: z.string().optional(),
  })
) {}

export class ListTeamQueryDto extends createZodDto(
  PaginationSchema.extend({
    adminRole: z.string().optional(),
    isActive:  z.string().optional(),
  })
) {}

export class ListInquiriesQueryDto extends createZodDto(
  PaginationSchema.extend({
    type:   z.string().optional(),
    status: z.string().optional(),
    search: z.string().optional(),
  })
) {}

export class ListTicketsQueryDto extends createZodDto(
  PaginationSchema.extend({
    status:     z.string().optional(),
    priority:   z.string().optional(),
    tenantId:   z.string().optional(),
    assignedTo: z.string().optional(),
  })
) {}

export class ListExpensesQueryDto extends createZodDto(
  PaginationSchema.extend({
    category: z.string().optional(),
    status:   z.string().optional(),
    from:     z.string().optional(),
    to:       z.string().optional(),
  })
) {}

export class ListAnnouncementsQueryDto extends createZodDto(
  PaginationSchema.extend({
    status: z.string().optional(),
    target: z.string().optional(),
  })
) {}

export class ListAuditQueryDto extends createZodDto(
  PaginationSchema.extend({
    tenantId: z.string().optional(),
    userId:   z.string().optional(),
    entity:   z.string().optional(),
    action:   z.string().optional(),
    from:     z.string().optional(),
    to:       z.string().optional(),
  })
) {}

export class ListUsersQueryDto extends createZodDto(
  PaginationSchema.extend({
    search: z.string().optional(),
    role:   z.string().optional(),
    status: z.string().optional(),
  })
) {}

// ── Tenant ─────────────────────────────────────────────────────────────────────

export class ListMembersQueryDto extends createZodDto(
  z.object({
    role:   z.string().optional(),
    status: z.string().optional(),
    search: z.string().optional(),
  })
) {}

export class ListCustomersQueryDto extends createZodDto(
  PaginationSchema.extend({
    search: z.string().optional(),
  })
) {}

export class ListProductsQueryDto extends createZodDto(
  PaginationSchema.extend({
    categoryId: z.string().optional(),
    search:     z.string().optional(),
    status:     z.string().optional(),
    featured:   z.string().optional(),
  })
) {}

export class ListIngredientsQueryDto extends createZodDto(
  z.object({
    search:     z.string().optional(),
    supplierId: z.string().optional(),
  })
) {}

export class ListStockMovementsQueryDto extends createZodDto(
  PaginationSchema.extend({
    ingredientId: z.string().optional(),
    type:         z.string().optional(),
    from:         z.string().optional(),
    to:           z.string().optional(),
  })
) {}

export class ListReservationsQueryDto extends createZodDto(
  z.object({
    status:  z.string().optional(),
    tableId: z.string().optional(),
    from:    z.string().optional(),
    to:      z.string().optional(),
  })
) {}

export class ListOrdersQueryDto extends createZodDto(
  PaginationSchema.extend({
    status:     z.string().optional(),
    type:       z.string().optional(),
    source:     z.string().optional(),
    tableId:    z.string().optional(),
    customerId: z.string().optional(),
    from:       z.string().optional(),
    to:         z.string().optional(),
    search:     z.string().optional(),
  })
) {}

export class ListPaymentsQueryDto extends createZodDto(
  z.object({
    orderId: z.string().optional(),
    status:  z.string().optional(),
  })
) {}

export class ListReceiptsQueryDto extends createZodDto(
  PaginationSchema.extend({
    status:     z.string().optional(),
    customerId: z.string().optional(),
  })
) {}

export class ListReviewsQueryDto extends createZodDto(
  PaginationSchema.extend({
    rating:    z.string().optional(),
    isVisible: z.string().optional(),
  })
) {}

export class ListShiftsQueryDto extends createZodDto(
  z.object({
    memberId: z.string().optional(),
    status:   z.string().optional(),
    from:     z.string().optional(),
    to:       z.string().optional(),
  })
) {}

export class ListTenantExpensesQueryDto extends createZodDto(
  PaginationSchema.extend({
    category: z.string().optional(),
    from:     z.string().optional(),
    to:       z.string().optional(),
  })
) {}

export class ListTenantTicketsQueryDto extends createZodDto(
  PaginationSchema.extend({
    status: z.string().optional(),
  })
) {}

export class CheckSlotsQueryDto extends createZodDto(
  z.object({
    date:    z.string().optional(),
    tableId: z.string().optional(),
  })
) {}