import { createZodDto } from 'nestjs-zod';
import {
  // Auth schemas
  RegisterSchema,
  LoginSchema,
  VerifyEmailSchema,
  VerifyPhoneSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
  CheckUsernameSchema,
  SetUsernameSchema,
  PhoneOtpRequestSchema,
  PhoneOtpLoginSchema,
  // User schemas
  UpdateProfileSchema,
  UpdateAvatarSchema,
  ChangePasswordSchema,
  CreateAddressSchema,
  UpdateAddressSchema,
  AddFavoriteSchema,
  AddPaymentMethodSchema,
  UpdatePaymentMethodSchema,
  UpdateNotifPrefSchema,
  // Tenant schemas
  CreateTenantSchema,
  CheckSlugSchema,
  UpdateTenantProfileSchema,
  UpdateTenantBrandingSchema,
  UpdateTenantSettingsSchema,
  // Member schemas
  InviteMemberSchema,
  CreateMemberSchema,
  UpdateMemberSchema,
  CreateShiftSchema,
  UpdateShiftSchema,
  ClockOutSchema,
  // Customer schemas
  CreateCustomerSchema,
  UpdateCustomerSchema,
  // Menu schemas
  CreateCategorySchema,
  UpdateCategorySchema,
  ReorderSchema,
  CreateProductSchema,
  UpdateProductSchema,
  CreateVariantSchema,
  UpdateVariantSchema,
  // Inventory schemas
  CreateSupplierSchema,
  UpdateSupplierSchema,
  CreateIngredientSchema,
  UpdateIngredientSchema,
  CreateStockMovementSchema,
  UpdateRecipeSchema,
  // Table schemas
  CreateTableSchema,
  UpdateTableSchema,
  SetTableStatusSchema,
  CreateReservationSchema,
  UpdateReservationSchema,
  CancelReservationSchema,
  // Order schemas
  CreateOrderSchema,
  UpdateOrderStatusSchema,
  CancelOrderSchema,
  AddOrderItemSchema,
  UpdateOrderItemSchema,
  AssignTableSchema,
  // Payment schemas
  CreatePaymentSchema,
  InitPaymentSchema,
  SettleByReferenceSchema,
  RefundPaymentSchema,
  // Review schemas
  CreateReviewSchema,
  ReplyReviewSchema,
  ToggleVisibilitySchema,
  ReportReviewSchema,
  // Expense schemas
  CreateTenantExpenseSchema,
  UpdateTenantExpenseSchema,
  // Inquiry schemas
  CreateInquirySchema,
  CreateTicketSchema,
  AddTicketMessageSchema,
  InviteAdminSchema,
  AcceptAdminInviteSchema,
  CreateAnnouncementSchema,
  UpdateAnnouncementSchema,
  // Media schemas
  GetUploadUrlSchema,
  ConfirmUploadSchema,
  LinkMediaSchema,
  SendVerificationEmailSchema,
  SendVerificationSmsSchema,
} from '@mikrochop/shared';

// ── Auth ──────────────────────────────────────────────────────────────────────
export class RegisterDto           extends createZodDto(RegisterSchema) {}
export class LoginDto              extends createZodDto(LoginSchema) {}
export class VerifyEmailDto        extends createZodDto(VerifyEmailSchema) {}
export class SendVerificationEmailDto extends createZodDto(SendVerificationEmailSchema) {}
export class SendVerificationSmsDto       extends createZodDto(SendVerificationSmsSchema) {}
export class VerifyPhoneDto        extends createZodDto(VerifyPhoneSchema) {}
export class ForgotPasswordDto     extends createZodDto(ForgotPasswordSchema) {}
export class ResetPasswordDto      extends createZodDto(ResetPasswordSchema) {}
export class CheckUsernameDto      extends createZodDto(CheckUsernameSchema) {}
export class SetUsernameDto        extends createZodDto(SetUsernameSchema) {}
export class PhoneOtpRequestDto    extends createZodDto(PhoneOtpRequestSchema) {}
export class PhoneOtpLoginDto      extends createZodDto(PhoneOtpLoginSchema) {}

// ── User ──────────────────────────────────────────────────────────────────────
export class UpdateProfileDto       extends createZodDto(UpdateProfileSchema) {}
export class UpdateAvatarDto        extends createZodDto(UpdateAvatarSchema) {}
export class ChangePasswordDto      extends createZodDto(ChangePasswordSchema) {}
export class CreateAddressDto       extends createZodDto(CreateAddressSchema) {}
export class UpdateAddressDto       extends createZodDto(UpdateAddressSchema) {}
export class AddFavoriteDto         extends createZodDto(AddFavoriteSchema) {}
export class AddPaymentMethodDto    extends createZodDto(AddPaymentMethodSchema) {}
export class UpdatePaymentMethodDto extends createZodDto(UpdatePaymentMethodSchema) {}
export class UpdateNotifPrefDto     extends createZodDto(UpdateNotifPrefSchema) {}

// ── Tenant ────────────────────────────────────────────────────────────────────
export class CreateTenantDto         extends createZodDto(CreateTenantSchema) {}
export class CheckSlugDto            extends createZodDto(CheckSlugSchema) {}
export class UpdateTenantProfileDto  extends createZodDto(UpdateTenantProfileSchema) {}
export class UpdateTenantBrandingDto extends createZodDto(UpdateTenantBrandingSchema) {}
export class UpdateTenantSettingsDto extends createZodDto(UpdateTenantSettingsSchema) {}

// ── Members ───────────────────────────────────────────────────────────────────
export class InviteMemberDto  extends createZodDto(InviteMemberSchema) {}
export class CreateMemberDto  extends createZodDto(CreateMemberSchema) {}
export class UpdateMemberDto  extends createZodDto(UpdateMemberSchema) {}
export class CreateShiftDto   extends createZodDto(CreateShiftSchema) {}
export class UpdateShiftDto   extends createZodDto(UpdateShiftSchema) {}
export class ClockOutDto      extends createZodDto(ClockOutSchema) {}

// ── Customers ─────────────────────────────────────────────────────────────────
export class CreateCustomerDto extends createZodDto(CreateCustomerSchema) {}
export class UpdateCustomerDto extends createZodDto(UpdateCustomerSchema) {}

// ── Menu ──────────────────────────────────────────────────────────────────────
export class CreateCategoryDto extends createZodDto(CreateCategorySchema) {}
export class UpdateCategoryDto extends createZodDto(UpdateCategorySchema) {}
export class ReorderDto        extends createZodDto(ReorderSchema) {}
export class CreateProductDto  extends createZodDto(CreateProductSchema) {}
export class UpdateProductDto  extends createZodDto(UpdateProductSchema) {}
export class CreateVariantDto  extends createZodDto(CreateVariantSchema) {}
export class UpdateVariantDto  extends createZodDto(UpdateVariantSchema) {}

// ── Inventory ─────────────────────────────────────────────────────────────────
export class CreateSupplierDto      extends createZodDto(CreateSupplierSchema) {}
export class UpdateSupplierDto      extends createZodDto(UpdateSupplierSchema) {}
export class CreateIngredientDto    extends createZodDto(CreateIngredientSchema) {}
export class UpdateIngredientDto    extends createZodDto(UpdateIngredientSchema) {}
export class CreateStockMovementDto extends createZodDto(CreateStockMovementSchema) {}
export class UpdateRecipeDto        extends createZodDto(UpdateRecipeSchema) {}

// ── Tables ────────────────────────────────────────────────────────────────────
export class CreateTableDto        extends createZodDto(CreateTableSchema) {}
export class UpdateTableDto        extends createZodDto(UpdateTableSchema) {}
export class SetTableStatusDto     extends createZodDto(SetTableStatusSchema) {}
export class CreateReservationDto  extends createZodDto(CreateReservationSchema) {}
export class UpdateReservationDto  extends createZodDto(UpdateReservationSchema) {}
export class CancelReservationDto  extends createZodDto(CancelReservationSchema) {}

// ── Orders ────────────────────────────────────────────────────────────────────
export class CreateOrderDto        extends createZodDto(CreateOrderSchema) {}
export class UpdateOrderStatusDto  extends createZodDto(UpdateOrderStatusSchema) {}
export class CancelOrderDto        extends createZodDto(CancelOrderSchema) {}
export class AddOrderItemDto       extends createZodDto(AddOrderItemSchema) {}
export class UpdateOrderItemDto    extends createZodDto(UpdateOrderItemSchema) {}
export class AssignTableDto        extends createZodDto(AssignTableSchema) {}

// ── Payments ──────────────────────────────────────────────────────────────────
export class CreatePaymentDto        extends createZodDto(CreatePaymentSchema) {}
export class InitPaymentDto          extends createZodDto(InitPaymentSchema) {}
export class SettleByReferenceDto    extends createZodDto(SettleByReferenceSchema) {}
export class RefundPaymentDto        extends createZodDto(RefundPaymentSchema) {}

// ── Reviews ───────────────────────────────────────────────────────────────────
export class CreateReviewDto        extends createZodDto(CreateReviewSchema) {}
export class ReplyReviewDto         extends createZodDto(ReplyReviewSchema) {}
export class ToggleVisibilityDto    extends createZodDto(ToggleVisibilitySchema) {}
export class ReportReviewDto        extends createZodDto(ReportReviewSchema) {}

// ── Expenses ──────────────────────────────────────────────────────────────────
export class CreateTenantExpenseDto   extends createZodDto(CreateTenantExpenseSchema) {}
export class UpdateTenantExpenseDto   extends createZodDto(UpdateTenantExpenseSchema) {}

// ── Inquiries & Tickets ───────────────────────────────────────────────────────
export class CreateInquiryDto       extends createZodDto(CreateInquirySchema) {}
export class CreateTicketDto        extends createZodDto(CreateTicketSchema) {}
export class AddTicketMessageDto    extends createZodDto(AddTicketMessageSchema) {}
export class InviteAdminDto         extends createZodDto(InviteAdminSchema) {}
export class AcceptAdminInviteDto   extends createZodDto(AcceptAdminInviteSchema) {}
export class CreateAnnouncementDto  extends createZodDto(CreateAnnouncementSchema) {}
export class UpdateAnnouncementDto  extends createZodDto(UpdateAnnouncementSchema) {}

// ── Media ─────────────────────────────────────────────────────────────────────
export class GetUploadUrlDto  extends createZodDto(GetUploadUrlSchema) {}
export class ConfirmUploadDto extends createZodDto(ConfirmUploadSchema) {}
export class LinkMediaDto     extends createZodDto(LinkMediaSchema) {}