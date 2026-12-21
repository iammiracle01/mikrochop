export const EVENTS = {

  // ── User ───────────────────────────────────────────────────────────────────
  USER_REGISTERED:                'event.user.registered',
  USER_EMAIL_VERIFIED:            'event.user.email_verified',
  USER_PHONE_VERIFIED:            'event.user.phone_verified',
  USER_PASSWORD_RESET:            'event.user.password_reset',
  USER_SUSPENDED:                 'event.user.suspended',
  USER_BANNED:                    'event.user.banned',
  USER_REACTIVATED:               'event.user.reactivated',

  // ── Tenant ─────────────────────────────────────────────────────────────────
  TENANT_CREATED:                 'event.tenant.created',
  TENANT_SUSPENDED:               'event.tenant.suspended',
  TENANT_REACTIVATED:             'event.tenant.reactivated',
  TENANT_DELETED:                 'event.tenant.deleted',

  // ── Order ──────────────────────────────────────────────────────────────────
  ORDER_CREATED:                  'event.order.created',
  ORDER_CONFIRMED:                'event.order.confirmed',
  ORDER_PREPARING:                'event.order.preparing',
  ORDER_READY:                    'event.order.ready',
  ORDER_DELIVERED:                'event.order.delivered',
  ORDER_COMPLETED:                'event.order.completed',
  ORDER_CANCELLED:                'event.order.cancelled',

  // ── Payment ────────────────────────────────────────────────────────────────
  PAYMENT_COMPLETED:              'event.payment.completed',
  PAYMENT_FAILED:                 'event.payment.failed',
  PAYMENT_REFUNDED:               'event.payment.refunded',

  // ── Inventory ──────────────────────────────────────────────────────────────
  INVENTORY_STOCK_DEDUCTED:       'event.inventory.stock_deducted',
  INVENTORY_STOCK_RESTORED:       'event.inventory.stock_restored',
  INVENTORY_LOW_STOCK:            'event.inventory.low_stock',

  // ── Reservation ────────────────────────────────────────────────────────────
  RESERVATION_CREATED:            'event.reservation.created',
  RESERVATION_CONFIRMED:          'event.reservation.confirmed',
  RESERVATION_CANCELLED:          'event.reservation.cancelled',
  RESERVATION_NO_SHOW:            'event.reservation.no_show',

  // ── Review ─────────────────────────────────────────────────────────────────
  REVIEW_CREATED:                 'event.review.created',
  REVIEW_REPLIED:                 'event.review.replied',
  REVIEW_REPORTED:                'event.review.reported',

  // ── Support ticket ─────────────────────────────────────────────────────────
  TICKET_CREATED:                 'event.ticket.created',
  TICKET_ASSIGNED:                'event.ticket.assigned',
  TICKET_MESSAGE_ADDED:           'event.ticket.message_added',
  TICKET_RESOLVED:                'event.ticket.resolved',
  TICKET_CLOSED:                  'event.ticket.closed',

  // ── Inquiry ────────────────────────────────────────────────────────────────
  INQUIRY_CREATED:                'event.inquiry.created',
  INQUIRY_RESPONDED:              'event.inquiry.responded',

  // ── Shift ──────────────────────────────────────────────────────────────────
  SHIFT_CLOCKED_IN:               'event.shift.clocked_in',
  SHIFT_CLOCKED_OUT:              'event.shift.clocked_out',

  // ── Member ─────────────────────────────────────────────────────────────────
  MEMBER_INVITED:                 'event.member.invited',
  MEMBER_JOINED:                  'event.member.joined',
  MEMBER_REMOVED:                 'event.member.removed',

  // ── Announcement ───────────────────────────────────────────────────────────
  ANNOUNCEMENT_PUBLISHED:         'event.announcement.published',

} as const;

// ─────────────────────────────────────────────────────────────────────────────
// Event payload types
// What each event carries when emitted
// ─────────────────────────────────────────────────────────────────────────────

export type EventPayloads = {

  [EVENTS.USER_REGISTERED]: {
    userId:    string;
    email:     string;
    firstName: string;
  };

  [EVENTS.USER_EMAIL_VERIFIED]: {
    userId: string;
    email:  string;
  };

  [EVENTS.USER_PHONE_VERIFIED]: {
    userId: string;
    phone:  string;
  };

  [EVENTS.USER_PASSWORD_RESET]: {
    userId: string;
    email:  string;
  };

  [EVENTS.USER_SUSPENDED]: {
    userId:      string;
    suspendedBy: string;
    reason?:     string;
  };

  [EVENTS.USER_BANNED]: {
    userId:    string;
    bannedBy:  string;
    reason?:   string;
  };

  [EVENTS.USER_REACTIVATED]: {
    userId:        string;
    reactivatedBy: string;
  };

  // ── Tenant ─────────────────────────────────────────────────────────────────

  [EVENTS.TENANT_CREATED]: {
    tenantId: string;
    ownerId:  string;
    name:     string;
    slug:     string;
    plan:     string;
  };

  [EVENTS.TENANT_SUSPENDED]: {
    tenantId:    string;
    suspendedBy: string;
    reason?:     string;
  };

  [EVENTS.TENANT_REACTIVATED]: {
    tenantId:      string;
    reactivatedBy: string;
  };

  [EVENTS.TENANT_DELETED]: {
    tenantId:  string;
    deletedBy: string;
  };

  // ── Order ──────────────────────────────────────────────────────────────────

  [EVENTS.ORDER_CREATED]: {
    orderId:      string;
    tenantId:     string;
    orderNumber:  string;
    customerId?:  string;
    userId?:      string;
    type:         string;
    source:       string;
    total:        number;
    currency:     string;
    itemCount:    number;
  };

  [EVENTS.ORDER_CONFIRMED]: {
    orderId:     string;
    tenantId:    string;
    orderNumber: string;
  };

  [EVENTS.ORDER_PREPARING]: {
    orderId:     string;
    tenantId:    string;
    orderNumber: string;
  };

  [EVENTS.ORDER_READY]: {
    orderId:     string;
    tenantId:    string;
    orderNumber: string;
  };

  [EVENTS.ORDER_DELIVERED]: {
    orderId:     string;
    tenantId:    string;
    orderNumber: string;
  };

  [EVENTS.ORDER_COMPLETED]: {
    orderId:     string;
    tenantId:    string;
    orderNumber: string;
    total:       number;
    customerId?: string;
  };

  [EVENTS.ORDER_CANCELLED]: {
    orderId:      string;
    tenantId:     string;
    orderNumber:  string;
    reason?:      string;
    cancelledBy?: string;
    customerId?:  string;
  };

  // ── Payment ────────────────────────────────────────────────────────────────

  [EVENTS.PAYMENT_COMPLETED]: {
    paymentId:   string;
    orderId:     string;
    tenantId:    string;
    amount:      number;
    currency:    string;
    method:      string;
  };

  [EVENTS.PAYMENT_FAILED]: {
    paymentId: string;
    orderId:   string;
    tenantId:  string;
    reason?:   string;
  };

  [EVENTS.PAYMENT_REFUNDED]: {
    paymentId:      string;
    orderId:        string;
    tenantId:       string;
    refundedAmount: number;
    reason?:        string;
  };

  // ── Inventory ──────────────────────────────────────────────────────────────

  [EVENTS.INVENTORY_STOCK_DEDUCTED]: {
    tenantId:     string;
    ingredientId: string;
    quantity:     number;
    orderId?:     string;
  };

  [EVENTS.INVENTORY_STOCK_RESTORED]: {
    tenantId:     string;
    ingredientId: string;
    quantity:     number;
    orderId?:     string;
  };

  [EVENTS.INVENTORY_LOW_STOCK]: {
    tenantId:      string;
    ingredientId:  string;
    name:          string;
    currentStock:  number;
    minStock:      number;
  };

  // ── Reservation ────────────────────────────────────────────────────────────

  [EVENTS.RESERVATION_CREATED]: {
    reservationId: string;
    tenantId:      string;
    tableId?:      string;
    guestName:     string;
    guestEmail?:   string;
    guestPhone?:   string;
    guestCount:    number;
    startsAt:      string;
  };

  [EVENTS.RESERVATION_CONFIRMED]: {
    reservationId: string;
    tenantId:      string;
    guestEmail?:   string;
    guestPhone?:   string;
    startsAt:      string;
  };

  [EVENTS.RESERVATION_CANCELLED]: {
    reservationId: string;
    tenantId:      string;
    guestEmail?:   string;
    guestPhone?:   string;
    reason?:       string;
  };

  [EVENTS.RESERVATION_NO_SHOW]: {
    reservationId: string;
    tenantId:      string;
  };

  // ── Review ─────────────────────────────────────────────────────────────────

  [EVENTS.REVIEW_CREATED]: {
    reviewId:  string;
    tenantId:  string;
    orderId:   string;
    rating:    number;
    userId?:   string;
  };

  [EVENTS.REVIEW_REPLIED]: {
    reviewId:  string;
    tenantId:  string;
  };

  [EVENTS.REVIEW_REPORTED]: {
    reviewId:   string;
    tenantId:   string;
    reportedBy: string;
    reason?:    string;
  };

  // ── Support ticket ─────────────────────────────────────────────────────────

  [EVENTS.TICKET_CREATED]: {
    ticketId:     string;
    ticketNumber: string;
    userId:       string;
    tenantId?:    string;
    subject:      string;
  };

  [EVENTS.TICKET_ASSIGNED]: {
    ticketId:   string;
    assignedTo: string;
  };

  [EVENTS.TICKET_MESSAGE_ADDED]: {
    ticketId:   string;
    messageId:  string;
    authorId:   string;
    isInternal: boolean;
    tenantId?:  string;
  };

  [EVENTS.TICKET_RESOLVED]: {
    ticketId: string;
    tenantId?: string;
    userId:   string;
  };

  [EVENTS.TICKET_CLOSED]: {
    ticketId: string;
    tenantId?: string;
  };

  // ── Inquiry ────────────────────────────────────────────────────────────────

  [EVENTS.INQUIRY_CREATED]: {
    inquiryId: string;
    type:      string;
    email:     string;
    name:      string;
  };

  [EVENTS.INQUIRY_RESPONDED]: {
    inquiryId:  string;
    respondedBy: string;
  };

  // ── Shift ──────────────────────────────────────────────────────────────────

  [EVENTS.SHIFT_CLOCKED_IN]: {
    shiftId:     string;
    tenantId:    string;
    memberId:    string;
    clockedInAt: string;
  };

  [EVENTS.SHIFT_CLOCKED_OUT]: {
    shiftId:      string;
    tenantId:     string;
    memberId:     string;
    clockedOutAt: string;
    breakMinutes: number;
  };

  // ── Member ─────────────────────────────────────────────────────────────────

  [EVENTS.MEMBER_INVITED]: {
    tenantId:  string;
    email:     string;
    role:      string;
    inviteId:  string;
  };

  [EVENTS.MEMBER_JOINED]: {
    tenantId:  string;
    memberId:  string;
    userId:    string;
    role:      string;
  };

  [EVENTS.MEMBER_REMOVED]: {
    tenantId:  string;
    memberId:  string;
    userId:    string;
  };

  // ── Announcement ───────────────────────────────────────────────────────────

  [EVENTS.ANNOUNCEMENT_PUBLISHED]: {
    announcementId: string;
    title:          string;
    target:         string;
  };

};