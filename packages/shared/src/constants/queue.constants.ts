// libs/shared/src/queues.ts

// ─────────────────────────────────────────────────────────────────────────────
// RabbitMQ queues
// One queue per microservice — each service listens on exactly one queue
// ─────────────────────────────────────────────────────────────────────────────

export const QUEUES = {
  AUTH:     'auth_queue',
  PLATFORM: 'platform_queue',
  TENANT:   'tenant_queue',
  MEDIA:    'media_queue',
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// Bull job queues
// Used by background workers (email, sms, image processing, cleanup, etc.)
// ─────────────────────────────────────────────────────────────────────────────

export const JOB_QUEUES = {
  EMAIL:      'email-queue',
  SMS:        'sms-queue',
  PUSH:       'push-queue',
  IMAGE:      'image-processing-queue',
  CLEANUP:    'cleanup-queue',
  ANALYTICS:  'analytics-queue',
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// Bull job names
// The actual job type sent to a job queue
// ─────────────────────────────────────────────────────────────────────────────

export const JOB_NAMES = {

  // ── Email ─────────────────────────────────────────────────────────────────
  SEND_VERIFICATION_EMAIL:        'send-verification-email',
  SEND_PASSWORD_RESET_EMAIL:      'send-password-reset-email',
  SEND_WELCOME_EMAIL:             'send-welcome-email',
  SEND_ADMIN_INVITE_EMAIL:        'send-admin-invite-email',
  SEND_STAFF_INVITE_EMAIL:        'send-staff-invite-email',
  SEND_ORDER_CONFIRMATION_EMAIL:  'send-order-confirmation-email',
  SEND_ORDER_STATUS_EMAIL:        'send-order-status-email',
  SEND_RESERVATION_EMAIL:         'send-reservation-email',
  SEND_TICKET_REPLY_EMAIL:        'send-ticket-reply-email',
  SEND_LOW_STOCK_ALERT_EMAIL:     'send-low-stock-alert-email',

  // ── SMS ───────────────────────────────────────────────────────────────────
  SEND_PHONE_OTP:                 'send-phone-otp',
  SEND_ORDER_SMS:                 'send-order-sms',

  // ── Push ──────────────────────────────────────────────────────────────────
  SEND_PUSH_NOTIFICATION:         'send-push-notification',

  // ── Image processing ──────────────────────────────────────────────────────
  PROCESS_IMAGE:                  'process-image',
  DELETE_IMAGE:                   'delete-image',

  // ── Cleanup ───────────────────────────────────────────────────────────────
  CLEANUP_EXPIRED_TOKENS:         'cleanup-expired-tokens',
  CLEANUP_EXPIRED_INVITES:        'cleanup-expired-invites',
  CLEANUP_EXPIRED_RESERVATIONS:   'cleanup-expired-reservations',

  // ── Analytics / aggregation ───────────────────────────────────────────────
  AGGREGATE_TENANT_RATING:        'aggregate-tenant-rating',
  UPDATE_CUSTOMER_STATS:          'update-customer-stats',

} as const;