// libs/shared/src/patterns.ts

// ─────────────────────────────────────────────────────────────────────────────
// AUTH SERVICE
// Queue: auth_queue
//
// Handles:
//   - Authentication (register, login, oauth, tokens)
//   - User profile, avatar, username
//   - Addresses
//   - Sessions / refresh tokens
//   - Internal user lookups (called by other services)
// ─────────────────────────────────────────────────────────────────────────────

export const AUTH_PATTERNS = {
  HEALTH:                     'auth.health',

  // ── Authentication ─────────────────────────────────────────────────────────
  REGISTER:                   'auth.register',
  LOGIN:                      'auth.login',
  OAUTH_LOGIN:                'auth.oauth.login',
  VERIFY_EMAIL:               'auth.email.verify',
  SEND_EMAIL_OTP:             'auth.email.otp.send',
  SEND_PHONE_OTP:             'auth.phone.otp.send',
  VERIFY_PHONE:               'auth.phone.verify',
  FORGOT_PASSWORD:            'auth.password.forgot',
  RESET_PASSWORD:             'auth.password.reset',
  REFRESH_TOKENS:             'auth.tokens.refresh',
  LOGOUT:                     'auth.logout',
  LOGOUT_ALL:                 'auth.logout.all',
  OAUTH_EXCHANGE:             'auth.oauth.code.exchange',

  // ── Passwordless phone-first auth ──────────────────────────────────────────
  // Sends an OTP to a phone — same endpoint works for existing users (sign-in)
  // and new users (auto-creates on verify). Customer-facing, marketplace app.
  PHONE_OTP_REQUEST:          'auth.phone.otp.request',
  // Verifies OTP, signs in (or creates user + signs in), issues tokens.
  PHONE_OTP_LOGIN:            'auth.phone.otp.login',

  // ── User profile ───────────────────────────────────────────────────────────
  GET_ME:                     'auth.user.me',
  UPDATE_PROFILE:             'auth.user.profile.update',
  UPDATE_AVATAR:              'auth.user.avatar.update',
  CHANGE_PASSWORD:            'auth.user.password.change',
  CHECK_USERNAME:             'auth.user.username.check',
  SET_USERNAME:               'auth.user.username.set',

  // ── Addresses ──────────────────────────────────────────────────────────────
  ADDRESS_LIST:               'auth.user.address.list',
  ADDRESS_ADD:                'auth.user.address.add',
  ADDRESS_UPDATE:             'auth.user.address.update',
  ADDRESS_DELETE:             'auth.user.address.delete',

  // ── Sessions ───────────────────────────────────────────────────────────────
  SESSION_LIST:               'auth.user.session.list',
  SESSION_REVOKE:             'auth.user.session.revoke',

  // ── Favorites ──────────────────────────────────────────────────────────────
  FAVORITE_LIST:              'auth.user.favorite.list',
  FAVORITE_ADD:               'auth.user.favorite.add',
  FAVORITE_REMOVE:            'auth.user.favorite.remove',

  // ── Payment methods ────────────────────────────────────────────────────────
  PAYMENT_METHOD_LIST:        'auth.user.payment_method.list',
  PAYMENT_METHOD_ADD:         'auth.user.payment_method.add',
  PAYMENT_METHOD_UPDATE:      'auth.user.payment_method.update',
  PAYMENT_METHOD_DELETE:      'auth.user.payment_method.delete',
  PAYMENT_METHOD_SET_DEFAULT: 'auth.user.payment_method.set_default',

  // ── Notification preferences ───────────────────────────────────────────────
  NOTIF_PREF_GET:             'auth.user.notif_pref.get',
  NOTIF_PREF_UPDATE:          'auth.user.notif_pref.update',

  // ── Internal ───────────────────────────────────────────────────────────────
  // Used by other services — not exposed via gateway
  INTERNAL_SEND_RECEIPT_EMAIL: 'auth.internal.mail.receipt',
  INTERNAL_FIND_BY_ID:        'auth.internal.user.find_by_id',
  INTERNAL_FIND_BY_EMAIL:     'auth.internal.user.find_by_email',
  INTERNAL_VALIDATE_TOKEN:    'auth.internal.token.validate',
  // Admin-create a login account (used by tenant team "add teammate" flow).
  // Find-or-create by email; only hashes a password when creating fresh.
  INTERNAL_ADMIN_CREATE_USER: 'auth.internal.user.admin_create',

} as const;

// ─────────────────────────────────────────────────────────────────────────────
// PLATFORM SERVICE
// Queue: platform_queue
//
// Handles:
//   - Admin team management
//   - Tenant oversight (suspend, reactivate, delete)
//   - Inquiries (public contact form — no auth)
//   - Support tickets (both admin-side and tenant-facing)
//   - Announcements
//   - Audit logs
//   - Admin-level user management
// ─────────────────────────────────────────────────────────────────────────────

export const PLATFORM_PATTERNS = {

  // ── Dashboard ──────────────────────────────────────────────────────────────
  GET_STATS:                  'platform.stats.get',
  GET_GROWTH:                 'platform.stats.growth',
  GET_REVENUE:                'platform.stats.revenue',
  GET_ALERTS:                 'platform.stats.alerts',
  GET_HEALTH:                 'platform.stats.health',

  // ── Orders ─────────────────────────────────────────────────────────────────
  ORDER_LIST:                 'platform.order.list',
  ORDER_GET:                  'platform.order.get',

  // ── Payments / Transactions ─────────────────────────────────────────────────
  PAYMENT_LIST:               'platform.payment.list',
  PAYMENT_GET:                'platform.payment.get',

  // ── Receipts ───────────────────────────────────────────────────────────────
  RECEIPT_LIST:               'platform.receipt.list',
  RECEIPT_GET:                'platform.receipt.get',

  // ── Tenants ────────────────────────────────────────────────────────────────
  TENANT_CREATE:              'platform.tenant.create',
  TENANT_LIST:                'platform.tenant.list',
  TENANT_GET:                 'platform.tenant.get',
  TENANT_UPDATE:              'platform.tenant.update',
  TENANT_SUSPEND:             'platform.tenant.suspend',
  TENANT_REACTIVATE:          'platform.tenant.reactivate',
  TENANT_DELETE:              'platform.tenant.delete',

  // ── Admin team ─────────────────────────────────────────────────────────────
  TEAM_LIST:                  'platform.team.list',
  TEAM_GET:                   'platform.team.get',
  TEAM_INVITE:                'platform.team.invite',
  TEAM_INVITE_ACCEPT:         'platform.team.invite.accept',
  TEAM_INVITE_REVOKE:         'platform.team.invite.revoke',
  TEAM_UPDATE:                'platform.team.update',
  TEAM_DEACTIVATE:            'platform.team.deactivate',

  // ── Inquiries ──────────────────────────────────────────────────────────────
  // Public contact form — no auth required
  // Admin manages responses
  INQUIRY_CREATE:             'platform.inquiry.create',
  INQUIRY_LIST:               'platform.inquiry.list',
  INQUIRY_GET:                'platform.inquiry.get',
  INQUIRY_ASSIGN:             'platform.inquiry.assign',
  INQUIRY_RESPOND:            'platform.inquiry.respond',
  INQUIRY_UPDATE_STATUS:      'platform.inquiry.status.update',

  // ── Support tickets ────────────────────────────────────────────────────────
  // Same handlers serve both admin and tenant scopes
  // Callers pass scope: 'admin' | 'tenant' to control filtering
  // Tenant scope: filters by tenantId + userId, hides isInternal messages
  // Admin scope:  sees everything
  TICKET_CREATE:              'platform.ticket.create',
  TICKET_LIST:                'platform.ticket.list',
  TICKET_GET:                 'platform.ticket.get',
  TICKET_ASSIGN:              'platform.ticket.assign',
  TICKET_UPDATE_STATUS:       'platform.ticket.status.update',
  TICKET_UPDATE_PRIORITY:     'platform.ticket.priority.update',
  TICKET_CLOSE:               'platform.ticket.close',
  TICKET_MESSAGE_LIST:        'platform.ticket.message.list',
  TICKET_MESSAGE_ADD:         'platform.ticket.message.add',

  // ── Announcements ──────────────────────────────────────────────────────────
  ANNOUNCEMENT_LIST:          'platform.announcement.list',
  ANNOUNCEMENT_GET:           'platform.announcement.get',
  ANNOUNCEMENT_CREATE:        'platform.announcement.create',
  ANNOUNCEMENT_UPDATE:        'platform.announcement.update',
  ANNOUNCEMENT_DELETE:        'platform.announcement.delete',
  ANNOUNCEMENT_MARK_READ:     'platform.announcement.mark_read',

  // ── Audit logs ─────────────────────────────────────────────────────────────
  AUDIT_LIST:                 'platform.audit.list',
  AUDIT_GET:                  'platform.audit.get',

  // ── Admin-level user management ────────────────────────────────────────────
  USER_CREATE:                'platform.user.create',
  USER_LIST:                  'platform.user.list',
  USER_GET:                   'platform.user.get',
  USER_SUSPEND:               'platform.user.suspend',
  USER_BAN:                   'platform.user.ban',
  USER_REACTIVATE:            'platform.user.reactivate',

  // ── Products (cross-tenant) ────────────────────────────────────────────────
  PRODUCT_LIST:               'platform.product.list',
  PRODUCT_GET:                'platform.product.get',

  // ── Reviews (cross-tenant) ─────────────────────────────────────────────────
  REVIEW_LIST:                'platform.review.list',
  REVIEW_GET:                 'platform.review.get',
  REVIEW_UPDATE:              'platform.review.update',

  // ── Suppliers (cross-tenant) ───────────────────────────────────────────────
  SUPPLIER_LIST:              'platform.supplier.list',
  SUPPLIER_GET:               'platform.supplier.get',

  // ── Categories (cross-tenant) ──────────────────────────────────────────────
  CATEGORY_LIST:              'platform.category.list',
  CATEGORY_GET:               'platform.category.get',

  // ── Ingredients (cross-tenant) ─────────────────────────────────────────────
  INGREDIENT_LIST:            'platform.ingredient.list',
  INGREDIENT_GET:             'platform.ingredient.get',

} as const;

// ─────────────────────────────────────────────────────────────────────────────
// TENANT SERVICE
// Queue: tenant_queue
//
// Handles everything inside a tenant's operational world:
//   - Tenant profile, branding, settings, dashboard
//   - Staff members + invites
//   - Customers (CRM)
//   - Menu: categories, products, variants
//   - Inventory: suppliers, ingredients, recipes, stock movements
//   - Tables + reservations
//   - Orders + order items
//   - Payments + refunds
//   - Receipts
//   - Reviews
//   - Shifts (scheduling + clock in/out)
//   - Tenant expenses
//   - In-app notifications
// ─────────────────────────────────────────────────────────────────────────────

export const TENANT_PATTERNS = {
  HEALTH:                     'tenant.health',

  // ── Tenant profile ─────────────────────────────────────────────────────────
  TENANT_GET_PROFILE:         'tenant.profile.get',
  TENANT_UPDATE_PROFILE:      'tenant.profile.update',
  TENANT_UPDATE_BRANDING:     'tenant.branding.update',
  TENANT_GET_SETTINGS:        'tenant.settings.get',
  TENANT_UPDATE_SETTINGS:     'tenant.settings.update',
  TENANT_GET_DASHBOARD:       'tenant.dashboard.get',
  TENANT_GET_BOOTSTRAP:       'tenant.bootstrap.get',
  TENANT_ACTIVITY_LIST:       'tenant.activity.list',
  TENANT_ANALYTICS:           'tenant.analytics.get',

  // ── Internal ───────────────────────────────────────────────────────────────
  // Called by platform-service — not exposed via gateway
  TENANT_INTERNAL_CREATE:     'tenant.internal.create',
  TENANT_INTERNAL_FIND_BY_ID: 'tenant.internal.find_by_id',
  TENANT_INTERNAL_FIND_BY_SLUG: 'tenant.internal.find_by_slug',

  // ── Members / staff ────────────────────────────────────────────────────────
  MEMBER_LIST:                'tenant.member.list',
  MEMBER_GET:                 'tenant.member.get',
  MEMBER_GET_BY_USER:         'tenant.member.get_by_user',
  MEMBER_CREATE:              'tenant.member.create',
  MEMBER_UPDATE:              'tenant.member.update',
  MEMBER_REMOVE:              'tenant.member.remove',
  MEMBER_INVITE:              'tenant.member.invite',
  MEMBER_INVITE_LIST:         'tenant.member.invite.list',
  MEMBER_INVITE_ACCEPT:       'tenant.member.invite.accept',
  MEMBER_INVITE_REVOKE:       'tenant.member.invite.revoke',
  MEMBER_INVITE_GET:          'tenant.member.invite.get',

  // ── Customers ──────────────────────────────────────────────────────────────
  CUSTOMER_LIST:              'tenant.customer.list',
  CUSTOMER_GET:               'tenant.customer.get',
  CUSTOMER_CREATE:            'tenant.customer.create',
  CUSTOMER_UPDATE:            'tenant.customer.update',
  CUSTOMER_DELETE:            'tenant.customer.delete',

  // ── Categories ─────────────────────────────────────────────────────────────
  CATEGORY_LIST:              'tenant.category.list',
  CATEGORY_GET:               'tenant.category.get',
  CATEGORY_CREATE:            'tenant.category.create',
  CATEGORY_UPDATE:            'tenant.category.update',
  CATEGORY_DELETE:            'tenant.category.delete',
  CATEGORY_REORDER:           'tenant.category.reorder',

  // ── Products ───────────────────────────────────────────────────────────────
  PRODUCT_LIST:               'tenant.product.list',
  PRODUCT_GET:                'tenant.product.get',
  PRODUCT_CREATE:             'tenant.product.create',
  PRODUCT_UPDATE:             'tenant.product.update',
  PRODUCT_DELETE:             'tenant.product.delete',
  PRODUCT_TOGGLE_AVAILABLE:   'tenant.product.toggle.available',
  PRODUCT_TOGGLE_FEATURED:    'tenant.product.toggle.featured',
  PRODUCT_REORDER:            'tenant.product.reorder',
  PRODUCT_UPDATE_STATUS:       'tenant.product.status.update',
  PRODUCT_RESTORE:             'tenant.product.restore',
  // ── Variants ───────────────────────────────────────────────────────────────
  VARIANT_LIST:               'tenant.variant.list',
  VARIANT_CREATE:             'tenant.variant.create',
  VARIANT_UPDATE:             'tenant.variant.update',
  VARIANT_DELETE:             'tenant.variant.delete',

  // ── Suppliers ──────────────────────────────────────────────────────────────
  SUPPLIER_LIST:              'tenant.supplier.list',
  SUPPLIER_GET:               'tenant.supplier.get',
  SUPPLIER_CREATE:            'tenant.supplier.create',
  SUPPLIER_UPDATE:            'tenant.supplier.update',
  SUPPLIER_DELETE:            'tenant.supplier.delete',

  // ── Ingredients ────────────────────────────────────────────────────────────
  INGREDIENT_LIST:            'tenant.ingredient.list',
  INGREDIENT_GET:             'tenant.ingredient.get',
  INGREDIENT_CREATE:          'tenant.ingredient.create',
  INGREDIENT_UPDATE:          'tenant.ingredient.update',
  INGREDIENT_DELETE:          'tenant.ingredient.delete',
  INGREDIENT_LOW_STOCK:       'tenant.ingredient.low_stock',

  // ── Recipes (product ↔ ingredient mapping) ─────────────────────────────────
  RECIPE_GET:                 'tenant.recipe.get',
  RECIPE_UPDATE:              'tenant.recipe.update',

  // ── Stock movements ────────────────────────────────────────────────────────
  STOCK_MOVEMENT_LIST:        'tenant.stock.movement.list',
  STOCK_MOVEMENT_CREATE:      'tenant.stock.movement.create',

  // ── Tables ─────────────────────────────────────────────────────────────────
  TABLE_LIST:                 'tenant.table.list',
  TABLE_GET:                  'tenant.table.get',
  TABLE_CREATE:               'tenant.table.create',
  TABLE_UPDATE:               'tenant.table.update',
  TABLE_DELETE:               'tenant.table.delete',
  TABLE_UPDATE_STATUS:        'tenant.table.status.update',

  // ── Reservations ───────────────────────────────────────────────────────────
  RESERVATION_LIST:           'tenant.reservation.list',
  RESERVATION_GET:            'tenant.reservation.get',
  RESERVATION_CREATE:         'tenant.reservation.create',
  RESERVATION_UPDATE:         'tenant.reservation.update',
  RESERVATION_CANCEL:         'tenant.reservation.cancel',
  RESERVATION_CHECK_SLOTS:    'tenant.reservation.slots.check',

  // ── Orders ─────────────────────────────────────────────────────────────────
  ORDER_LIST:                 'tenant.order.list',
  ORDER_GET:                  'tenant.order.get',
  ORDER_CREATE:               'tenant.order.create',
  ORDER_UPDATE_STATUS:        'tenant.order.status.update',
  ORDER_CANCEL:               'tenant.order.cancel',
  ORDER_ADD_ITEM:             'tenant.order.item.add',
  ORDER_UPDATE_ITEM:          'tenant.order.item.update',
  ORDER_REMOVE_ITEM:          'tenant.order.item.remove',
  ORDER_ASSIGN_TABLE:         'tenant.order.table.assign',

  // ── Payments ───────────────────────────────────────────────────────────────
  PAYMENT_LIST:               'tenant.payment.list',
  PAYMENT_GET:                'tenant.payment.get',
  PAYMENT_CREATE:             'tenant.payment.create',
  PAYMENT_VERIFY:             'tenant.payment.verify',
  PAYMENT_REFUND:             'tenant.payment.refund',
  PAYMENT_INIT:               'tenant.payment.init',    // start a provider checkout
  PAYMENT_SETTLE:             'tenant.payment.settle',  // settle by reference (webhook / return)
  PAYMENT_LIST_BANKS:         'tenant.payment.list_banks',
  PAYMENT_REGISTER_SUBACCOUNT:'tenant.payment.register_subaccount',

  // ── Receipts ───────────────────────────────────────────────────────────────
  RECEIPT_LIST:               'tenant.receipt.list',
  RECEIPT_GET:                'tenant.receipt.get',
  RECEIPT_GENERATE:           'tenant.receipt.generate',
  RECEIPT_UPDATE:             'tenant.receipt.update',
  // ── Reviews ────────────────────────────────────────────────────────────────
  REVIEW_LIST:                'tenant.review.list',
  REVIEW_GET:                 'tenant.review.get',
  REVIEW_CREATE:              'tenant.review.create',
  REVIEW_REPLY:               'tenant.review.reply',
  REVIEW_TOGGLE_VISIBILITY:   'tenant.review.visibility.toggle',
  REVIEW_REPORT:              'tenant.review.report',

  // ── Shifts ─────────────────────────────────────────────────────────────────
  SHIFT_LIST:                 'tenant.shift.list',
  SHIFT_GET:                  'tenant.shift.get',
  SHIFT_CREATE:               'tenant.shift.create',
  SHIFT_UPDATE:               'tenant.shift.update',
  SHIFT_DELETE:               'tenant.shift.delete',
  SHIFT_CLOCK_IN:             'tenant.shift.clock_in',
  SHIFT_CLOCK_OUT:            'tenant.shift.clock_out',

  // ── Tenant expenses ────────────────────────────────────────────────────────
  EXPENSE_LIST:               'tenant.expense.list',
  EXPENSE_GET:                'tenant.expense.get',
  EXPENSE_CREATE:             'tenant.expense.create',
  EXPENSE_UPDATE:             'tenant.expense.update',
  EXPENSE_DELETE:             'tenant.expense.delete',

  // ── Tenant Messages (customer inbox) ──────────────────────────────────────
  MESSAGE_LIST:               'tenant.message.list',
  MESSAGE_GET:                'tenant.message.get',
  MESSAGE_CREATE:             'tenant.message.create',
  MESSAGE_MARK_READ:          'tenant.message.mark_read',
  MESSAGE_UNREAD_COUNT:       'tenant.message.unread_count',
  MESSAGE_DELETE:             'tenant.message.delete',

  // ── Notifications ──────────────────────────────────────────────────────────
  NOTIFICATION_LIST:          'tenant.notification.list',
  NOTIFICATION_UNREAD_COUNT:  'tenant.notification.unread_count',
  NOTIFICATION_MARK_READ:     'tenant.notification.mark_read',
  NOTIFICATION_MARK_ALL_READ: 'tenant.notification.mark_all_read',
  NOTIFICATION_DELETE:        'tenant.notification.delete',

} as const;

// ─────────────────────────────────────────────────────────────────────────────
// MEDIA SERVICE
// Queue: media_queue
//
// Handles:
//   - ImageKit signed upload URL generation
//   - Confirming + recording uploads in DB
//   - Deleting images
//   - Listing images per entity
// ─────────────────────────────────────────────────────────────────────────────

export const MEDIA_PATTERNS = {
  HEALTH:                     'media.health',
  GET_UPLOAD_URL:             'media.upload_url.get',
  CONFIRM_UPLOAD:             'media.upload.confirm',
  // Server-side upload: the gateway forwards the file bytes and the media
  // service uploads to ImageKit itself. Fallback for clients that can't reach
  // ImageKit directly from the browser.
  UPLOAD_DIRECT:              'media.upload.server',
  LINK_ENTITY:                'media.link.entity',
  DELETE:                     'media.delete',
  LIST:                       'media.list',
} as const;