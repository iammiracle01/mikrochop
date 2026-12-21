import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PLATFORM_PATTERNS } from '@mikrochop/shared';
import { AppService }        from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  // ─────────────────────────────────────────────
  // STATS
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.GET_STATS)
  getStats() {
    return this.appService.getStats();
  }

  @MessagePattern(PLATFORM_PATTERNS.GET_GROWTH)
  getGrowth(@Payload() data: { months?: number }) {
    return this.appService.getGrowth(data?.months);
  }

  @MessagePattern(PLATFORM_PATTERNS.GET_REVENUE)
  getRevenue(@Payload() data: { months?: number }) {
    return this.appService.getRevenue(data?.months);
  }

  @MessagePattern(PLATFORM_PATTERNS.GET_ALERTS)
  getAlerts() {
    return this.appService.getAlerts();
  }

  @MessagePattern(PLATFORM_PATTERNS.GET_HEALTH)
  getHealth() {
    return this.appService.getHealth();
  }

  // ─────────────────────────────────────────────
  // ORDERS
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.ORDER_LIST)
  listOrders(@Payload() query: any) {
    return this.appService.listOrders(query);
  }

  @MessagePattern(PLATFORM_PATTERNS.ORDER_GET)
  getOrder(@Payload() data: { orderId: string }) {
    return this.appService.getOrder(data.orderId);
  }

  // ─────────────────────────────────────────────
  // PAYMENTS / TRANSACTIONS
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.PAYMENT_LIST)
  listPayments(@Payload() query: any) {
    return this.appService.listPayments(query);
  }

  @MessagePattern(PLATFORM_PATTERNS.PAYMENT_GET)
  getPayment(@Payload() data: { paymentId: string }) {
    return this.appService.getPayment(data.paymentId);
  }

  // ─────────────────────────────────────────────
  // RECEIPTS
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.RECEIPT_LIST)
  listReceipts(@Payload() query: any) {
    return this.appService.listReceipts(query);
  }

  @MessagePattern(PLATFORM_PATTERNS.RECEIPT_GET)
  getReceipt(@Payload() data: { receiptId: string }) {
    return this.appService.getReceipt(data.receiptId);
  }

  // ─────────────────────────────────────────────
  // PRODUCTS
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.PRODUCT_LIST)
  listProducts(@Payload() query: any) {
    return this.appService.listProducts(query);
  }

  @MessagePattern(PLATFORM_PATTERNS.PRODUCT_GET)
  getProduct(@Payload() data: { productId: string }) {
    return this.appService.getProduct(data.productId);
  }

  // ─────────────────────────────────────────────
  // REVIEWS
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.REVIEW_LIST)
  listReviews(@Payload() query: any) {
    return this.appService.listReviews(query);
  }

  @MessagePattern(PLATFORM_PATTERNS.REVIEW_GET)
  getReview(@Payload() data: { reviewId: string }) {
    return this.appService.getReview(data.reviewId);
  }

  @MessagePattern(PLATFORM_PATTERNS.REVIEW_UPDATE)
  updateReview(@Payload() data: { reviewId: string; isVisible?: boolean; reply?: string }) {
    const { reviewId, ...rest } = data;
    return this.appService.updateReview(reviewId, rest);
  }

  // ─────────────────────────────────────────────
  // SUPPLIERS
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.SUPPLIER_LIST)
  listSuppliers(@Payload() query: any) {
    return this.appService.listSuppliers(query);
  }

  @MessagePattern(PLATFORM_PATTERNS.SUPPLIER_GET)
  getSupplier(@Payload() data: { supplierId: string }) {
    return this.appService.getSupplier(data.supplierId);
  }

  // ─────────────────────────────────────────────
  // CATEGORIES
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.CATEGORY_LIST)
  listCategories(@Payload() query: any) {
    return this.appService.listCategories(query);
  }

  @MessagePattern(PLATFORM_PATTERNS.CATEGORY_GET)
  getCategory(@Payload() data: { categoryId: string }) {
    return this.appService.getCategory(data.categoryId);
  }

  // ─────────────────────────────────────────────
  // INGREDIENTS
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.INGREDIENT_LIST)
  listIngredients(@Payload() query: any) {
    return this.appService.listIngredients(query);
  }

  @MessagePattern(PLATFORM_PATTERNS.INGREDIENT_GET)
  getIngredient(@Payload() data: { ingredientId: string }) {
    return this.appService.getIngredient(data.ingredientId);
  }

  // ─────────────────────────────────────────────
  // TENANTS
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.TENANT_CREATE)
  createTenant(@Payload() data: any) {
    return this.appService.createTenant(data);
  }

  @MessagePattern(PLATFORM_PATTERNS.TENANT_LIST)
  listTenants(@Payload() query: any) {
    return this.appService.listTenants(query);
  }

  @MessagePattern(PLATFORM_PATTERNS.TENANT_GET)
  getTenant(@Payload() data: { tenantId: string }) {
    return this.appService.getTenant(data.tenantId);
  }

  @MessagePattern(PLATFORM_PATTERNS.TENANT_UPDATE)
  updateTenant(@Payload() data: { tenantId: string; updatedBy?: string; data: any }) {
    return this.appService.updateTenant(data.tenantId, data.data, data.updatedBy);
  }

  @MessagePattern(PLATFORM_PATTERNS.TENANT_DELETE)
  deleteTenant(@Payload() data: { tenantId: string; deletedBy?: string }) {
    return this.appService.deleteTenant(data.tenantId, data.deletedBy);
  }

  @MessagePattern(PLATFORM_PATTERNS.TENANT_SUSPEND)
  suspendTenant(
    @Payload() data: { tenantId: string; reason?: string; suspendedBy?: string },
  ) {
    return this.appService.suspendTenant(data.tenantId, data.reason, data.suspendedBy);
  }

  @MessagePattern(PLATFORM_PATTERNS.TENANT_REACTIVATE)
  reactivateTenant(@Payload() data: { tenantId: string; reactivatedBy?: string }) {
    return this.appService.reactivateTenant(data.tenantId, data.reactivatedBy);
  }



  // ─────────────────────────────────────────────
  // ADMIN TEAM
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.TEAM_LIST)
  listTeam(@Payload() query: any) {
    return this.appService.listTeam(query);
  }

  @MessagePattern(PLATFORM_PATTERNS.TEAM_GET)
  getTeamMember(@Payload() data: { memberId: string }) {
    return this.appService.getTeamMember(data.memberId);
  }
  
  @MessagePattern(PLATFORM_PATTERNS.TEAM_UPDATE)
  updateTeamMember(@Payload() data: { memberId: string; updatedBy: string; data: any }) {
    return this.appService.updateTeamMember(data.memberId, data.data, data.updatedBy);
  }

  @MessagePattern(PLATFORM_PATTERNS.TEAM_INVITE)
  inviteTeamMember(@Payload() data: { invitedBy: string; data: any }) {
    return this.appService.inviteTeamMember(data.invitedBy, data.data);
  }

  @MessagePattern(PLATFORM_PATTERNS.TEAM_INVITE_ACCEPT)
  acceptTeamInvite(@Payload() data: { token: string; password: string }) {
    return this.appService.acceptTeamInvite(data.token, data.password);
  }

  @MessagePattern(PLATFORM_PATTERNS.TEAM_INVITE_REVOKE)
  revokeTeamInvite(@Payload() data: { inviteId: string; revokedBy: string }) {
    return this.appService.revokeTeamInvite(data.inviteId, data.revokedBy);
  }

  @MessagePattern(PLATFORM_PATTERNS.TEAM_DEACTIVATE)
  deactivateTeamMember(@Payload() data: { memberId: string; deactivatedBy: string }) {
    return this.appService.deactivateTeamMember(data.memberId, data.deactivatedBy);
  }


  // ─────────────────────────────────────────────
  // INQUIRIES
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.INQUIRY_CREATE)
  createInquiry(@Payload() data: any) {
    return this.appService.createInquiry(data);
  }

  @MessagePattern(PLATFORM_PATTERNS.INQUIRY_LIST)
  listInquiries(@Payload() query: any) {
    return this.appService.listInquiries(query);
  }

  @MessagePattern(PLATFORM_PATTERNS.INQUIRY_GET)
  getInquiry(@Payload() data: { inquiryId: string }) {
    return this.appService.getInquiry(data.inquiryId);
  }

  @MessagePattern(PLATFORM_PATTERNS.INQUIRY_ASSIGN)
  assignInquiry(@Payload() data: { inquiryId: string; assignedTo: string }) {
    return this.appService.assignInquiry(data.inquiryId, data.assignedTo);
  }

  @MessagePattern(PLATFORM_PATTERNS.INQUIRY_RESPOND)
  respondToInquiry(@Payload() data: { inquiryId: string; response: string; respondedBy: string }) {
    return this.appService.respondToInquiry(data.inquiryId, data.response, data.respondedBy);
  }

  @MessagePattern(PLATFORM_PATTERNS.INQUIRY_UPDATE_STATUS)
  updateInquiryStatus(@Payload() data: { inquiryId: string; status: string }) {
    return this.appService.updateInquiryStatus(data.inquiryId, data.status);
  }

  // ─────────────────────────────────────────────
  // SUPPORT TICKETS
  // scope: 'admin' | 'tenant' controls visibility
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.TICKET_CREATE)
  createTicket(@Payload() data: {
    userId:    string;
    tenantId?: string;
    subject:   string;
    message:   string;
    category?: string;
    priority?: string;
  }) {
    return this.appService.createTicket(data);
  }

  @MessagePattern(PLATFORM_PATTERNS.TICKET_LIST)
  listTickets(@Payload() data: {
    scope?:    'admin' | 'tenant';
    tenantId?: string;
    userId?:   string;
    query?:    any;
  }) {
    return this.appService.listTickets(data);
  }

  @MessagePattern(PLATFORM_PATTERNS.TICKET_GET)
  getTicket(@Payload() data: {
    ticketId:  string;
    scope?:    'admin' | 'tenant';
    tenantId?: string;
    userId?:   string;
  }) {
    return this.appService.getTicket(data);
  }

  @MessagePattern(PLATFORM_PATTERNS.TICKET_ASSIGN)
  assignTicket(@Payload() data: { ticketId: string; assignedTo: string }) {
    return this.appService.assignTicket(data.ticketId, data.assignedTo);
  }

  @MessagePattern(PLATFORM_PATTERNS.TICKET_UPDATE_STATUS)
  updateTicketStatus(@Payload() data: { ticketId: string; status: string }) {
    return this.appService.updateTicketStatus(data.ticketId, data.status);
  }

  @MessagePattern(PLATFORM_PATTERNS.TICKET_UPDATE_PRIORITY)
  updateTicketPriority(@Payload() data: { ticketId: string; priority: string }) {
    return this.appService.updateTicketPriority(data.ticketId, data.priority);
  }

  @MessagePattern(PLATFORM_PATTERNS.TICKET_CLOSE)
  closeTicket(@Payload() data: { ticketId: string; closedBy: string }) {
    return this.appService.closeTicket(data.ticketId, data.closedBy);
  }

  @MessagePattern(PLATFORM_PATTERNS.TICKET_MESSAGE_LIST)
  listTicketMessages(@Payload() data: {
    ticketId:  string;
    scope?:    'admin' | 'tenant';
    tenantId?: string;
    userId?:   string;
  }) {
    return this.appService.listTicketMessages(data);
  }

  @MessagePattern(PLATFORM_PATTERNS.TICKET_MESSAGE_ADD)
  addTicketMessage(@Payload() data: {
    ticketId:   string;
    authorId:   string;
    body:       string;
    isInternal: boolean;
    tenantId?:  string;
    scope?:     'admin' | 'tenant';
  }) {
    return this.appService.addTicketMessage(data);
  }

  // ─────────────────────────────────────────────
  // ANNOUNCEMENTS
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.ANNOUNCEMENT_LIST)
  listAnnouncements(@Payload() query: any) {
    return this.appService.listAnnouncements(query);
  }

  @MessagePattern(PLATFORM_PATTERNS.ANNOUNCEMENT_CREATE)
  createAnnouncement(@Payload() data: { createdBy: string; data: any }) {
    return this.appService.createAnnouncement(data.createdBy, data.data);
  }

  @MessagePattern(PLATFORM_PATTERNS.ANNOUNCEMENT_GET)
  getAnnouncement(@Payload() data: { announcementId: string }) {
    return this.appService.getAnnouncement(data.announcementId);
  }

  @MessagePattern(PLATFORM_PATTERNS.ANNOUNCEMENT_UPDATE)
  updateAnnouncement(@Payload() data: { announcementId: string; data: any }) {
    return this.appService.updateAnnouncement(data.announcementId, data.data);
  }

  @MessagePattern(PLATFORM_PATTERNS.ANNOUNCEMENT_DELETE)
  deleteAnnouncement(@Payload() data: { announcementId: string }) {
    return this.appService.deleteAnnouncement(data.announcementId);
  }

  @MessagePattern(PLATFORM_PATTERNS.ANNOUNCEMENT_MARK_READ)
  markAnnouncementRead(@Payload() data: { announcementId: string; tenantId: string }) {
    return this.appService.markAnnouncementRead(data.announcementId, data.tenantId);
  }

  // ─────────────────────────────────────────────
  // AUDIT LOGS
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.AUDIT_LIST)
  listAuditLogs(@Payload() query: any) {
    return this.appService.listAuditLogs(query);
  }

  @MessagePattern(PLATFORM_PATTERNS.AUDIT_GET)
  getAuditLog(@Payload() data: { auditId: string }) {
    return this.appService.getAuditLog(data.auditId);
  }

  // ─────────────────────────────────────────────
  // PLATFORM USER MANAGEMENT
  // ─────────────────────────────────────────────

  @MessagePattern(PLATFORM_PATTERNS.USER_CREATE)
  createUser(@Payload() data: any) {
    return this.appService.createUser(data);
  }

  @MessagePattern(PLATFORM_PATTERNS.USER_LIST)
  listUsers(@Payload() query: any) {
    return this.appService.listUsers(query);
  }

  @MessagePattern(PLATFORM_PATTERNS.USER_GET)
  getUser(@Payload() data: { userId: string }) {
    return this.appService.getUser(data.userId);
  }

  @MessagePattern(PLATFORM_PATTERNS.USER_SUSPEND)
  suspendUser(@Payload() data: { userId: string; reason?: string; suspendedBy: string }) {
    return this.appService.suspendUser(data.userId, data.reason, data.suspendedBy);
  }

  @MessagePattern(PLATFORM_PATTERNS.USER_BAN)
  banUser(@Payload() data: { userId: string; reason?: string; bannedBy: string }) {
    return this.appService.banUser(data.userId, data.reason, data.bannedBy);
  }

  @MessagePattern(PLATFORM_PATTERNS.USER_REACTIVATE)
  reactivateUser(@Payload() data: { userId: string; reactivatedBy: string }) {
    return this.appService.reactivateUser(data.userId, data.reactivatedBy);
  }
}